import type { Dispatch, SetStateAction } from 'react';

export interface DeviceStatus {
  pump: boolean;
  led: boolean;
  servo: number;
}

export interface DashboardOutletContext {
  deviceStatus: DeviceStatus;
  setDeviceStatus: Dispatch<SetStateAction<DeviceStatus>>;
}
