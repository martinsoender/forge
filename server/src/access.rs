use axum::{
    Json,
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
};
use reqwest::{Client, Url, redirect::Policy};
use serde::Deserialize;
use serde_json::json;
use std::time::Duration;
use uuid::Uuid;

#[derive(Clone)]
pub struct Access {
    client: Client,
    hanko: Option<Url>,
    cerbos: Url,
}

#[derive(Debug)]
pub enum Failure {
    Invalid,
    Unauthenticated,
    Forbidden,
    Unavailable,
}

#[derive(serde::Serialize, utoipa::ToSchema)]
pub struct ApiError {
    code: &'static str,
}

impl IntoResponse for Failure {
    fn into_response(self) -> Response {
        let (status, code) = match self {
            Self::Invalid => (StatusCode::BAD_REQUEST, "invalid_account"),
            Self::Unauthenticated => (StatusCode::UNAUTHORIZED, "unauthenticated"),
            Self::Forbidden => (StatusCode::FORBIDDEN, "forbidden"),
            Self::Unavailable => (StatusCode::SERVICE_UNAVAILABLE, "access_unavailable"),
        };
        tracing::info!(status = status.as_u16(), code, "project request rejected");
        (status, Json(ApiError { code })).into_response()
    }
}

fn endpoint(base: &str, path: &str) -> Result<Url, String> {
    let url = Url::parse(base).map_err(|_| "invalid access service URL")?;
    if !(url.scheme() == "https"
        || url.scheme() == "http"
            && matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]")))
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || url.path() != "/"
    {
        return Err("access services require HTTPS origins (HTTP allowed on loopback)".into());
    }
    url.join(path)
        .map_err(|_| "invalid access service path".into())
}

fn credential(headers: &HeaderMap) -> Result<&str, Failure> {
    let mut auth = headers.get_all(header::AUTHORIZATION).iter();
    let token = if let Some(value) = auth.next() {
        if auth.next().is_some() {
            return Err(Failure::Unauthenticated);
        }
        value
            .to_str()
            .ok()
            .and_then(|v| v.split_once(' '))
            .filter(|(scheme, _)| scheme.eq_ignore_ascii_case("Bearer"))
            .map(|(_, v)| v)
    } else {
        let mut cookies = headers
            .get_all(header::COOKIE)
            .iter()
            .filter_map(|v| v.to_str().ok())
            .flat_map(|v| v.split(';'))
            .filter_map(|c| c.trim().strip_prefix("hanko="));
        let value = cookies.next();
        if cookies.next().is_some() {
            return Err(Failure::Unauthenticated);
        }
        value
    };
    token
        .filter(|v| {
            !v.is_empty()
                && v.len() <= 8192
                && v.bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))
        })
        .ok_or(Failure::Unauthenticated)
}

#[derive(Deserialize)]
struct Session {
    is_valid: bool,
    user_id: Option<Uuid>,
    claims: Option<Claims>,
}
#[derive(Deserialize)]
struct Claims {
    sub: Option<Uuid>,
}

impl Access {
    pub fn from_env() -> Result<Self, String> {
        let hanko = std::env::var("HANKO_API_URL")
            .ok()
            .filter(|v| !v.is_empty());
        let cerbos = std::env::var("CERBOS_URL").unwrap_or_else(|_| "http://127.0.0.1:3592".into());
        Self::new(hanko.as_deref(), &cerbos)
    }

    fn new(hanko: Option<&str>, cerbos: &str) -> Result<Self, String> {
        Ok(Self {
            client: Client::builder()
                .timeout(Duration::from_secs(5))
                .redirect(Policy::none())
                .build()
                .map_err(|_| "cannot initialize access client")?,
            hanko: hanko
                .map(|url| endpoint(url, "/sessions/validate"))
                .transpose()?,
            cerbos: endpoint(cerbos, "/api/check/resources")?,
        })
    }

    #[tracing::instrument(skip_all)]
    async fn authenticate(&self, headers: &HeaderMap) -> Result<Uuid, Failure> {
        let token = credential(headers)?;
        let url = self.hanko.clone().ok_or(Failure::Unavailable)?;
        let response = self
            .client
            .get(url)
            .bearer_auth(token)
            .send()
            .await
            .map_err(|_| Failure::Unavailable)?;
        match response.status() {
            StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => {
                return Err(Failure::Unauthenticated);
            }
            StatusCode::OK => {}
            _ => return Err(Failure::Unavailable),
        }
        let session = response
            .json::<Session>()
            .await
            .map_err(|_| Failure::Unavailable)?;
        if !session.is_valid {
            return Err(Failure::Unauthenticated);
        }
        let sub = session.claims.and_then(|c| c.sub);
        if let (Some(a), Some(b)) = (session.user_id, sub)
            && a != b
        {
            return Err(Failure::Unauthenticated);
        }
        session
            .user_id
            .or(sub)
            .filter(|id| !id.is_nil())
            .ok_or(Failure::Unauthenticated)
    }

    #[tracing::instrument(skip_all)]
    pub async fn list_projects(&self, headers: &HeaderMap, account: Uuid) -> Result<(), Failure> {
        let user = self.authenticate(headers).await?;
        let request = json!({
        "principal":{"id":user,"roles":["user"]},
        "resources":[{"resource":{"kind":"account","id":account},"actions":["list_projects"]}]
        });
        let response = self
            .client
            .post(self.cerbos.clone())
            .json(&request)
            .send()
            .await
            .map_err(|_| Failure::Unavailable)?;
        if response.status() != StatusCode::OK {
            return Err(Failure::Unavailable);
        }
        let decision = response
            .json::<serde_json::Value>()
            .await
            .map_err(|_| Failure::Unavailable)?;
        let Some([result]) = decision["results"].as_array().map(Vec::as_slice) else {
            return Err(Failure::Unavailable);
        };
        if result["resource"]["id"] != account.to_string()
            || result["resource"]["kind"] != "account"
        {
            return Err(Failure::Unavailable);
        }
        match result["actions"]["list_projects"].as_str() {
            Some("EFFECT_ALLOW") if account == user => Ok(()),
            Some("EFFECT_ALLOW" | "EFFECT_DENY") => Err(Failure::Forbidden),
            _ => Err(Failure::Unavailable),
        }
    }
}
#[cfg(test)]
mod tests;
