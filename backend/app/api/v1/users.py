from typing import Annotated

from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUserDep, DBSessionDep, require_role
from app.db.repositories.users import UserRepository
from app.schemas.user import UserOut, UserUpdateRequest

router = APIRouter()

AdminDep = Annotated[None, require_role(["admin"])]

VALID_ROLES = {"farmer", "manager", "admin"}


def to_user_out(user) -> UserOut:
    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        is_active=user.is_active,
    )


@router.get("", response_model=list[UserOut])
def list_users(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _admin: AdminDep = None,
) -> list[UserOut]:
    """List all users (admin only)."""
    repo = UserRepository(db)
    users = repo.list_all()
    return [to_user_out(user) for user in users]


@router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdateRequest,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _admin: AdminDep = None,
) -> UserOut:
    """Update a user's editable fields (admin only)."""
    repo = UserRepository(db)
    user = repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if payload.email is not None:
        normalized_email = payload.email.strip().lower()
        if not normalized_email:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Email cannot be empty",
            )
        existing_user = repo.get_by_email(normalized_email)
        if existing_user is not None and existing_user.id != user.id:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists")
        user.email = normalized_email

    if payload.full_name is not None:
        normalized_name = payload.full_name.strip()
        if not normalized_name:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Full name cannot be empty",
            )
        user.full_name = normalized_name

    if payload.role is not None:
        normalized_role = payload.role.strip().lower()
        if normalized_role not in VALID_ROLES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Role must be one of: farmer, manager, admin",
            )
        user.role = normalized_role

    if payload.is_active is not None:
        user.is_active = payload.is_active

    repo.update(user)
    return to_user_out(user)


@router.patch("/{user_id}/activate", response_model=UserOut)
def activate_user(
    user_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _admin: AdminDep = None,
) -> UserOut:
    """Activate a user account (admin only)."""
    repo = UserRepository(db)
    user = repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.is_active = True
    repo.update(user)
    return to_user_out(user)


@router.patch("/{user_id}/deactivate", response_model=UserOut)
def deactivate_user(
    user_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _admin: AdminDep = None,
) -> UserOut:
    """Deactivate a user account (admin only)."""
    repo = UserRepository(db)
    user = repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.is_active = False
    repo.update(user)
    return to_user_out(user)


@router.delete("/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _admin: AdminDep = None,
) -> None:
    """Delete a user (admin only)."""
    repo = UserRepository(db)
    user = repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account",
        )
    repo.delete(user)
