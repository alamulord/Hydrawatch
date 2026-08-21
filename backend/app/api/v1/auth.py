from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from jose import jwt, JWTError

from app.db.session import get_db
from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_current_active_user
)
from app.schemas.auth import (
    UserCreate,
    UserResponse,
    UserLogin,
    Token,
    RefreshTokenRequest
)
from app.models.user import User, UserRole
from app.services.auth_service import (
    get_user_by_email,
    create_user,
    authenticate_user
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account"
)
def register_user(
    user_in: UserCreate,
    db: Session = Depends(get_db)
):
    """
    Registers a new user account.
    If no users exist in the database, the first user is automatically promoted to Admin.
    """
    existing_user = get_user_by_email(db, user_in.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # First user bootstrap check
    user_count = db.query(User).count()
    if user_count == 0:
        user_in.role = UserRole.ADMIN

    user = create_user(db, user_in)
    return user

@router.post(
    "/login",
    response_model=Token,
    summary="User Login — returns access & refresh tokens"
)
def login(
    user_in: UserLogin,
    db: Session = Depends(get_db)
):
    """
    Authenticates a user via JSON payload (`email` and `password`).
    Returns JWT access and refresh token pair.
    """
    user = authenticate_user(db, email=user_in.email, password=user_in.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )

    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    refresh_token = create_refresh_token(data={"sub": user.id, "role": user.role})
    
    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=expires_in_seconds
    )

@router.post(
    "/login/form",
    response_model=Token,
    summary="OAuth2 Password Form Login (Swagger UI compatible)"
)
def login_form(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    """
    OAuth2 compatible token login, used by Swagger UI docs.
    """
    user = authenticate_user(db, email=form_data.username, password=form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )

    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    refresh_token = create_refresh_token(data={"sub": user.id, "role": user.role})
    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=expires_in_seconds
    )

@router.post(
    "/refresh",
    response_model=Token,
    summary="Refresh access token using valid refresh token"
)
def refresh_token(
    payload_in: RefreshTokenRequest,
    db: Session = Depends(get_db)
):
    """
    Validates a refresh token and generates a new access token.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(payload_in.refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        token_type: str = payload.get("token_type")
        if user_id is None or token_type != "refresh":
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise credentials_exception

    new_access_token = create_access_token(data={"sub": user.id, "role": user.role})
    new_refresh_token = create_refresh_token(data={"sub": user.id, "role": user.role})
    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return Token(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        expires_in=expires_in_seconds
    )

@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user profile"
)
def get_me(
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns the profile information of the currently authenticated user.
    """
    return current_user
