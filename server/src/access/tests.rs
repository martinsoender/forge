use super::*;
use axum::{
    Router,
    body::Body,
    http::Request,
    routing::{get, post},
};
use serde_json::Value;
use tower::ServiceExt;

const ALICE: &str = "11111111-1111-4111-8111-111111111111";
const BOB: &str = "22222222-2222-4222-8222-222222222222";

async fn serve(routes: Router) -> String {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, routes).await.unwrap() });
    url
}
async fn hanko(headers: HeaderMap) -> Json<Value> {
    assert!(!headers.contains_key(header::COOKIE));
    Json(match headers[header::AUTHORIZATION].to_str().unwrap() {
        "Bearer active" => json!({"is_valid":true,"claims":{"sub":ALICE}}),
        "Bearer missing" => json!({"is_valid":true}),
        "Bearer conflict" => json!({"is_valid":true,"user_id":BOB,"claims":{"sub":ALICE}}),
        _ => json!({"is_valid":false,"user_id":ALICE}),
    })
}
async fn api(effect: &'static str) -> Router {
    let services = Router::new().route("/sessions/validate", get(hanko)).route(
        "/api/check/resources",
        post(
            move |headers: HeaderMap, Json(body): Json<Value>| async move {
                assert!(!headers.contains_key(header::AUTHORIZATION));
                assert!(!headers.contains_key(header::COOKIE));
                assert_eq!(body["principal"], json!({"id":ALICE,"roles":["user"]}));
                assert_eq!(body["resources"][0]["actions"], json!(["list_projects"]));
                let resource = &body["resources"][0]["resource"];
                if effect == "bad" {
                    return Json(json!({"results":[]}));
                }
                Json(json!({"results":[{"resource":resource,"actions":{"list_projects":effect}}]}))
            },
        ),
    );
    let url = serve(services).await;
    crate::app(Access::new(Some(&url), &url).unwrap())
}
async fn check(router: &Router, id: &str, token: &str, expected: StatusCode) {
    let mut request = Request::get(format!("/api/users/{id}/projects"))
        .header("x-role", "admin")
        .header("x-user-id", id);
    if !token.is_empty() {
        request = request.header(header::COOKIE, format!("other=ignored; hanko={token}"))
    }
    let response = router
        .clone()
        .oneshot(request.body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), expected);
    assert_eq!(response.headers()[header::CACHE_CONTROL], "no-store");
    let bytes = axum::body::to_bytes(response.into_body(), 65536)
        .await
        .unwrap();
    let body: Value = serde_json::from_slice(&bytes).unwrap();
    if expected == StatusCode::OK {
        assert_eq!(body.as_array().unwrap().len(), 15)
    } else {
        assert!(body["code"].is_string());
        assert_eq!(body.as_object().unwrap().len(), 1)
    }
}

#[tokio::test]
async fn requires_valid_unambiguous_identity() {
    let router = api("EFFECT_ALLOW").await;
    for token in ["", "revoked", "missing", "conflict", "active; hanko=other"] {
        check(&router, ALICE, token, StatusCode::UNAUTHORIZED).await;
    }
    check(&router, "invalid", "active", StatusCode::BAD_REQUEST).await;
}
#[tokio::test]
async fn own_account_only_even_if_policy_is_overly_permissive() {
    let router = api("EFFECT_ALLOW").await;
    check(&router, ALICE, "active", StatusCode::OK).await;
    check(&router, BOB, "active", StatusCode::FORBIDDEN).await;
}
#[tokio::test]
async fn requires_explicit_allow() {
    check(
        &api("EFFECT_DENY").await,
        ALICE,
        "active",
        StatusCode::FORBIDDEN,
    )
    .await;
    for effect in ["bad", "unknown"] {
        check(
            &api(effect).await,
            ALICE,
            "active",
            StatusCode::SERVICE_UNAVAILABLE,
        )
        .await;
    }
}
#[tokio::test]
async fn unavailable_dependencies_fail_closed() {
    let missing = serve(Router::new()).await;
    let valid = serve(Router::new().route("/sessions/validate", get(hanko))).await;
    for url in [None, Some(missing.as_str()), Some(valid.as_str())] {
        let router = crate::app(Access::new(url, &missing).unwrap());
        check(&router, ALICE, "active", StatusCode::SERVICE_UNAVAILABLE).await;
    }
}
#[tokio::test]
#[ignore = "requires a running Cerbos instance and TEST_CERBOS_URL"]
async fn real_policy() {
    let cerbos = std::env::var("TEST_CERBOS_URL").unwrap();
    let valid = serve(Router::new().route("/sessions/validate", get(hanko))).await;
    let router = crate::app(Access::new(Some(&valid), &cerbos).unwrap());
    check(&router, ALICE, "active", StatusCode::OK).await;
    check(&router, BOB, "active", StatusCode::FORBIDDEN).await;
}

#[tokio::test]
async fn bearer_takes_precedence_over_cookie() {
    let router = api("EFFECT_ALLOW").await;
    for (bearer, cookie, status) in [
        ("active", "revoked", StatusCode::OK),
        ("revoked", "active", StatusCode::UNAUTHORIZED),
    ] {
        let request = Request::get(format!("/api/users/{ALICE}/projects"))
            .header(header::AUTHORIZATION, format!("Bearer {bearer}"))
            .header(header::COOKIE, format!("hanko={cookie}"))
            .body(Body::empty())
            .unwrap();
        assert_eq!(
            router.clone().oneshot(request).await.unwrap().status(),
            status
        )
    }
}

#[test]
fn rejects_insecure_remote_services() {
    assert!(Access::new(Some("http://example.org"), "https://pdp.example.org").is_err());
    assert!(Access::new(None, "http://example.org").is_err());
}
