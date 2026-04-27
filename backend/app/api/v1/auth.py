from fastapi import APIRouter

from app.api.deps import AuthServiceDep, CurrentUserDep
from app.core.security import create_access_token
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserOut

router = APIRouter()


@router.post("/register", response_model=UserOut, status_code=201)
def register(payload: RegisterRequest, auth_service: AuthServiceDep) -> UserOut:
    """Register a new user. Account is created as inactive (admin must approve)."""
    return auth_service.register(payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, auth_service: AuthServiceDep) -> TokenResponse:
    """Authenticate and return a JWT token."""
    user = auth_service.authenticate(payload.username, payload.password)
    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        user=UserOut(
            id=user.id,
            username=user.username,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
        ),
    )


@router.post("/logout")
def logout() -> dict[str, str]:
    """Logout (stateless JWT — just return success)."""
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: CurrentUserDep) -> UserOut:
    """Get current authenticated user profile."""
    return UserOut(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        is_active=current_user.is_active,
    )
