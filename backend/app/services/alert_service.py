import logging
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.alert import Alert
from app.db.models.alert_rule import AlertRule
from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading
from app.db.repositories.alerts import AlertRepository, AlertRuleRepository
from app.schemas.alert import AlertOut, AlertRuleCreate, AlertRuleOut, AlertRuleUpdate

logger = logging.getLogger(__name__)


class AlertService:
    def __init__(self, db: Session):
        self.db = db
        self.alerts = AlertRepository(db)
        self.rules = AlertRuleRepository(db)

    def list_rules(self) -> list[AlertRuleOut]:
        return [self._rule_to_out(rule) for rule in self.rules.list_all()]

    def create_rule(self, data: AlertRuleCreate, user_id: int) -> AlertRuleOut:
        rule = AlertRule(
            sensor_type=self._normalize_sensor_type(data.sensor_type),
            condition=self._normalize_condition(data.condition),
            threshold=data.threshold,
            is_active=True,
            created_by=user_id,
        )
        return self._rule_to_out(self.rules.create(rule))

    def update_rule(self, rule_id: int, data: AlertRuleUpdate) -> AlertRuleOut:
        rule = self.rules.get_by_id(rule_id)
        if rule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert rule not found")

        if data.sensor_type is not None:
            rule.sensor_type = self._normalize_sensor_type(data.sensor_type)
        if data.condition is not None:
            rule.condition = self._normalize_condition(data.condition)
        if data.threshold is not None:
            rule.threshold = data.threshold
        if data.is_active is not None:
            rule.is_active = data.is_active

        return self._rule_to_out(self.rules.update(rule))

    def delete_rule(self, rule_id: int) -> None:
        rule = self.rules.get_by_id(rule_id)
        if rule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert rule not found")
        self.rules.delete(rule)

    def list_alerts(self, *, is_read: bool | None = None) -> list[AlertOut]:
        return [self._alert_to_out(alert) for alert in self.alerts.list_all(is_read=is_read)]

    def unread_count(self) -> int:
        return self.alerts.count_unread()

    def mark_as_read(self, alert_id: int) -> AlertOut:
        alert = self.alerts.get_by_id(alert_id)
        if alert is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
        alert.is_read = True
        return self._alert_to_out(self.alerts.update(alert))

    def mark_all_read(self) -> int:
        return self.alerts.mark_all_read()

    def evaluate_alerts(self) -> int:
        created = 0
        for rule in self.rules.list_active():
            sensor = self.db.execute(
                select(Sensor).where(Sensor.sensor_type == rule.sensor_type).limit(1)
            ).scalar_one_or_none()
            if sensor is None:
                continue

            latest_reading = self.db.execute(
                select(SensorReading)
                .where(SensorReading.sensor_id == sensor.id)
                .order_by(SensorReading.recorded_at.desc(), SensorReading.id.desc())
                .limit(1)
            ).scalar_one_or_none()
            if latest_reading is None or not self._violates(rule, latest_reading.value):
                continue

            since = datetime.now(UTC) - timedelta(minutes=5)
            if self.alerts.has_recent_duplicate(
                rule_id=rule.id,
                reading_id=latest_reading.id,
                since=since,
            ):
                continue

            self.alerts.create(
                Alert(
                    alert_rule_id=rule.id,
                    sensor_reading_id=latest_reading.id,
                    message=self._build_message(rule, latest_reading.value),
                    is_read=False,
                )
            )
            created += 1

        return created

    @staticmethod
    def _violates(rule: AlertRule, value: float) -> bool:
        if rule.condition == "above":
            return value > rule.threshold
        return value < rule.threshold

    @staticmethod
    def _build_message(rule: AlertRule, value: float) -> str:
        label_map = {
            "temperature": "Nhiệt độ",
            "humidity": "Độ ẩm không khí",
            "soil_moisture": "Độ ẩm đất",
            "light": "Ánh sáng",
        }
        label = label_map.get(rule.sensor_type, rule.sensor_type)
        if rule.condition == "above":
            return f"{label} vượt ngưỡng {rule.threshold:g} (hiện tại {value:g})"
        return f"{label} thấp hơn ngưỡng {rule.threshold:g} (hiện tại {value:g})"

    def _rule_to_out(self, rule: AlertRule) -> AlertRuleOut:
        return AlertRuleOut(
            id=rule.id,
            sensor_type=rule.sensor_type,
            condition=rule.condition,
            threshold=rule.threshold,
            is_active=rule.is_active,
        )

    def _alert_to_out(self, alert: Alert) -> AlertOut:
        rule = self.rules.get_by_id(alert.alert_rule_id)
        if rule is None:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Alert rule missing")
        reading = self.db.execute(
            select(SensorReading).where(SensorReading.id == alert.sensor_reading_id)
        ).scalar_one()
        return AlertOut(
            id=alert.id,
            alert_rule_id=alert.alert_rule_id,
            sensor_reading_id=alert.sensor_reading_id,
            sensor_type=rule.sensor_type,
            condition=rule.condition,
            threshold=rule.threshold,
            message=alert.message,
            value=reading.value,
            is_read=alert.is_read,
            created_at=alert.created_at,
        )

    @staticmethod
    def _normalize_sensor_type(sensor_type: str) -> str:
        value = sensor_type.strip().lower().replace("soilmoisture", "soil_moisture")
        value = value.replace("soil-moisture", "soil_moisture")
        allowed = {"temperature", "humidity", "soil_moisture", "light"}
        if value not in allowed:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Unsupported sensor_type",
            )
        return value

    @staticmethod
    def _normalize_condition(condition: str) -> str:
        value = condition.strip().lower()
        if value not in {"above", "below"}:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="condition must be either 'above' or 'below'",
            )
        return value
