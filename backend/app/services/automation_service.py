import logging

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading
from app.db.models.moisture_rule import MoistureRule
from app.db.repositories.automation import MoistureRuleRepository
from app.db.repositories.devices import DeviceRepository
from app.schemas.automation import MoistureRuleCreate, MoistureRuleOut, MoistureRuleUpdate
from app.services.command_service import CommandService

logger = logging.getLogger(__name__)


class AutomationService:
    def __init__(self, db: Session):
        self.db = db
        self.rules = MoistureRuleRepository(db)
        self.devices = DeviceRepository(db)

    def list_rules(self) -> list[MoistureRuleOut]:
        return [self._to_out(rule) for rule in self.rules.list_all()]

    def create_rule(self, data: MoistureRuleCreate, user_id: int) -> MoistureRuleOut:
        self._validate_thresholds(data.threshold_low, data.threshold_high)
        device = self.devices.get_by_id(data.device_id)
        if device is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")
        if device.device_type != "pump":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Moisture automation currently supports pump devices only",
            )

        rule = MoistureRule(
            device_id=data.device_id,
            threshold_low=data.threshold_low,
            threshold_high=data.threshold_high,
            is_active=True,
            created_by=user_id,
        )
        return self._to_out(self.rules.create(rule))

    def update_rule(self, rule_id: int, data: MoistureRuleUpdate) -> MoistureRuleOut:
        rule = self.rules.get_by_id(rule_id)
        if rule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Moisture rule not found")

        threshold_low = data.threshold_low if data.threshold_low is not None else rule.threshold_low
        threshold_high = data.threshold_high if data.threshold_high is not None else rule.threshold_high
        self._validate_thresholds(threshold_low, threshold_high)

        if data.threshold_low is not None:
            rule.threshold_low = data.threshold_low
        if data.threshold_high is not None:
            rule.threshold_high = data.threshold_high
        if data.is_active is not None:
            rule.is_active = data.is_active

        return self._to_out(self.rules.update(rule))

    def delete_rule(self, rule_id: int) -> None:
        rule = self.rules.get_by_id(rule_id)
        if rule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Moisture rule not found")
        self.rules.delete(rule)

    async def evaluate_moisture_rules(self) -> int:
        sensor = self.db.execute(
            select(Sensor).where(Sensor.sensor_type == "soil_moisture").limit(1)
        ).scalar_one_or_none()
        if sensor is None:
            logger.info("No soil moisture sensor configured; skipping moisture automation")
            return 0

        latest_reading = self.db.execute(
            select(SensorReading)
            .where(SensorReading.sensor_id == sensor.id)
            .order_by(SensorReading.recorded_at.desc())
            .limit(1)
        ).scalar_one_or_none()
        if latest_reading is None:
            logger.info("No soil moisture readings available; skipping moisture automation")
            return 0

        commands_sent = 0
        command_service = CommandService(self.db)

        for rule in self.rules.list_active():
            device = self.devices.get_by_id(rule.device_id)
            if device is None:
                continue

            if latest_reading.value < rule.threshold_low and device.current_state != "1":
                await command_service.send_command(device.id, "1", rule.created_by or 1)
                commands_sent += 1
                logger.info(
                    "Moisture rule %s turned pump ON at value=%s", rule.id, latest_reading.value
                )
            elif latest_reading.value > rule.threshold_high and device.current_state != "0":
                await command_service.send_command(device.id, "0", rule.created_by or 1)
                commands_sent += 1
                logger.info(
                    "Moisture rule %s turned pump OFF at value=%s", rule.id, latest_reading.value
                )

        return commands_sent

    @staticmethod
    def _validate_thresholds(threshold_low: float, threshold_high: float) -> None:
        if threshold_low >= threshold_high:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="threshold_low must be lower than threshold_high",
            )

    def _to_out(self, rule: MoistureRule) -> MoistureRuleOut:
        device = self.devices.get_by_id(rule.device_id)
        return MoistureRuleOut(
            id=rule.id,
            device_id=rule.device_id,
            device_name=device.name if device else f"Device {rule.device_id}",
            threshold_low=rule.threshold_low,
            threshold_high=rule.threshold_high,
            is_active=rule.is_active,
        )
