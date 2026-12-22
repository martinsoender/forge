#![forbid(unsafe_code)]
mod access;
use access::{Access, ApiError, Failure};
use axum::{
    Json, Router,
    extract::{Path, State},
    http::{HeaderMap, StatusCode, header},
    routing::{any, get},
};
use tower_http::{services::ServeDir, set_header::SetResponseHeaderLayer};
use utoipa::{OpenApi, ToSchema};
use uuid::Uuid;

async fn health() -> &'static str {
    "ok"
}

#[derive(serde::Serialize, serde::Deserialize, ToSchema)]
struct Project {
    project: String,
    status: String,
    owner: String,
    created: String,
    updated: String,
}

#[derive(OpenApi)]
#[openapi(paths(projects), components(schemas(Project, ApiError)), modifiers(&SessionSchemes))]
struct Api;

struct SessionSchemes;
impl utoipa::Modify for SessionSchemes {
    fn modify(&self, api: &mut utoipa::openapi::OpenApi) {
        use utoipa::openapi::security::{
            ApiKey, ApiKeyValue, Http, HttpAuthScheme, SecurityScheme,
        };
        let components = api.components.get_or_insert_default();
        components.add_security_scheme(
            "session",
            SecurityScheme::ApiKey(ApiKey::Cookie(ApiKeyValue::new("hanko"))),
        );
        components.add_security_scheme(
            "bearer",
            SecurityScheme::Http(Http::new(HttpAuthScheme::Bearer)),
        );
    }
}

#[utoipa::path(
    get, path = "/api/users/{account}/projects",
    params(("account" = Uuid, Path)),
    security(("session" = []), ("bearer" = [])),
    responses(
        (status = 200, body = [Project]),
        (status = 400, body = ApiError, description = "Invalid account"),
        (status = 401, body = ApiError, description = "Invalid session"),
        (status = 403, body = ApiError, description = "Access denied"),
        (status = 503, body = ApiError, description = "Access service unavailable")
    )
)]
#[tracing::instrument(skip_all)]
async fn projects(
    State(access): State<Access>,
    Path(account): Path<String>,
    headers: HeaderMap,
) -> Result<Json<Vec<Project>>, Failure> {
    let id = Uuid::parse_str(&account).map_err(|_| Failure::Invalid)?;
    access.list_projects(&headers, id).await?;
    // Shared synthetic fixture until the project store is implemented.
    serde_json::from_str(include_str!("../../web/src/features/home/projects.json"))
        .map(Json)
        .map_err(|_| Failure::Unavailable)
}

fn app(access: Access) -> Router {
    let api = Router::new()
        .route("/health", get(health))
        .route("/users/{account}/projects", get(projects))
        .fallback(any(|| async {
            (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({"code":"not_found"})),
            )
        }))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            header::HeaderValue::from_static("no-store"),
        ))
        .with_state(access);
    Router::new()
        .nest("/api", api)
        .fallback_service(ServeDir::new("web/dist"))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    if std::env::args().nth(1).as_deref() == Some("openapi") {
        println!("{}", Api::openapi().to_json()?);
        return Ok(());
    }
    tracing_subscriber::fmt().init();
    if cfg!(debug_assertions) {
        let _ = dotenvy::from_path(".env");
    }
    let port = std::env::var("PORT").unwrap_or_else(|_| "3000".into());
    let router = app(Access::from_env()?);
    let listener = tokio::net::TcpListener::bind(format!("0.0.0.0:{port}")).await?;
    axum::serve(listener, router).await?;
    Ok(())
}
