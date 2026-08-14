from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from backend.auth import create_access_token, get_current_admin, verify_password
from backend.database import get_session
from backend.models import AdminUser
from backend.schemas import AdminLoginRequest, AdminLoginResponse

router = APIRouter(prefix="/api/admin", tags=["Admin Auth"])


@router.post("/login", response_model=AdminLoginResponse)
def admin_login(request: AdminLoginRequest, session: Session = Depends(get_session)):
    """Authenticate teacher/admin credentials and generate access token."""
    statement = select(AdminUser).where(AdminUser.username == request.username)
    admin = session.exec(statement).first()

    if not admin or not verify_password(request.password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account is inactive",
        )

    access_token = create_access_token(data={"sub": admin.username, "role": admin.role})

    return AdminLoginResponse(
        access_token=access_token,
        token_type="bearer",
        admin_name=admin.full_name,
        username=admin.username,
    )


@router.get("/me")
def get_current_admin_info(current_admin: AdminUser = Depends(get_current_admin)):
    """Return currently authenticated admin user info."""
    return {
        "id": current_admin.id,
        "username": current_admin.username,
        "full_name": current_admin.full_name,
        "role": current_admin.role,
    }
