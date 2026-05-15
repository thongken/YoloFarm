from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "YoloFarm Backend"
    env: str = "dev"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    log_level: str = "INFO"

    database_url: str = "postgresql+psycopg://yolofarm:yolofarm@localhost:5432/yolofarm"

    jwt_secret_key: str = "change_me"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    adafruit_io_username: str = ""
    adafruit_io_key: str = ""
    adafruit_io_base_url: str = "https://io.adafruit.com/api/v2"

    ai_plant_disease_url: str = "http://ai-plant-disease:8001"
    ai_voice_url: str = "http://ai-voice:8002"

    scheduler_timezone: str = "Asia/Ho_Chi_Minh"

    upload_dir: str = "./uploads"
    max_image_size_mb: int = 10

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)


settings = Settings()
