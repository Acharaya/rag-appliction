from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db import Base, get_db

test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
Base.metadata.create_all(bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


client = TestClient(app)


def test_signup_login_and_me():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=test_engine)

    # 1. Sign up
    signup_res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Aryan Tiwary",
            "email": "aryan@example.com",
            "password": "securepassword123",
        },
    )
    assert signup_res.status_code == 201
    data = signup_res.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "aryan@example.com"
    assert data["user"]["full_name"] == "Aryan Tiwary"
    token = data["access_token"]

    # 2. Duplicate signup rejected
    dup_res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Aryan Tiwary",
            "email": "aryan@example.com",
            "password": "securepassword123",
        },
    )
    assert dup_res.status_code == 409

    # 3. Login with valid credentials
    login_res = client.post(
        "/api/auth/login",
        json={
            "email": "aryan@example.com",
            "password": "securepassword123",
        },
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["email"] == "aryan@example.com"

    # 4. Login with wrong password fails
    bad_login = client.post(
        "/api/auth/login",
        json={
            "email": "aryan@example.com",
            "password": "wrongpassword",
        },
    )
    assert bad_login.status_code == 401

    # 5. Fetch current user with token
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "aryan@example.com"

    # 6. Invalid token rejected
    bad_me = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert bad_me.status_code == 401
