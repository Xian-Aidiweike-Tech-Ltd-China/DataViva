import express from 'express';
import type { Request, Response } from 'express';

const router = express.Router();

// Mock data generators
const generateEnergyConsumption = () => ({
  dates: Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  }),
  waterConsumption: Array.from({ length: 7 }, () => Math.floor(Math.random() * 1000) + 500)
});

const generateEquipmentStatus = () => ({
  online: Math.floor(Math.random() * 80) + 15,
  offline: Math.floor(Math.random() * 10) + 2,
  fault: Math.floor(Math.random() * 5) + 1
});

const generateMaterialConsumption = () => ({
  dates: Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  }),
  materials: [
    { name: '物料1', data: Array.from({ length: 7 }, () => Math.floor(Math.random() * 100) + 50) },
    { name: '物料2', data: Array.from({ length: 7 }, () => Math.floor(Math.random() * 100) + 30) },
    { name: '物料3', data: Array.from({ length: 7 }, () => Math.floor(Math.random() * 100) + 20) }
  ]
});

const generateEnvironmentalMetrics = () => ({
  data: [
    { metric: '温度', value: `${(Math.random() * 10 + 20).toFixed(1)}°C` },
    { metric: '湿度', value: `${(Math.random() * 20 + 40).toFixed(1)}%` },
    { metric: '压力', value: `${(Math.random() * 50 + 100).toFixed(1)}Pa` },
    { metric: '噪音', value: `${(Math.random() * 20 + 60).toFixed(1)}dB` }
  ]
});

const generateAlarmData = () => ({
  data: [
    { level: '高', event: '设备温度过高', status: '未处理', time: new Date().toLocaleTimeString() },
    { level: '中', event: '压力异常', status: '处理中', time: new Date(Date.now() - 300000).toLocaleTimeString() },
    { level: '低', event: '维护提醒', status: '已处理', time: new Date(Date.now() - 600000).toLocaleTimeString() }
  ]
});

const generateProductionData = () => ({
  products: ['产品A', '产品B', '产品C', '产品D'],
  production: Array.from({ length: 4 }, () => Math.floor(Math.random() * 1000) + 500)
});

const generateTemperatureTrend = () => ({
  times: Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`),
  temperatures: Array.from({ length: 24 }, () => Math.floor(Math.random() * 10) + 20)
});

const generateQualityData = () => ({
  data: Array.from({ length: 50 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100
  }))
});

const generateSafetyData = () => ({
  data: [
    { zone: '生产区A', status: '正常', level: '低' },
    { zone: '生产区B', status: '警告', level: '中' },
    { zone: '存储区', status: '正常', level: '低' },
    { zone: '办公区', status: '正常', level: '低' }
  ]
});

const generateMaintenanceData = () => ({
  equipment: ['设备A', '设备B', '设备C', '设备D', '设备E'],
  daysRemaining: Array.from({ length: 5 }, () => Math.floor(Math.random() * 30) + 1)
});

const generatePerformanceData = () => ({
  data: [
    { name: '生产效率', value: Math.floor(Math.random() * 20) + 80 },
    { name: '质量指标', value: Math.floor(Math.random() * 15) + 85 },
    { name: '安全评分', value: Math.floor(Math.random() * 10) + 90 },
    { name: '能耗效率', value: Math.floor(Math.random() * 25) + 75 }
  ]
});

// API endpoints
router.get('/energy-consumption', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /energy-consumption at ${new Date().toISOString()}`);
  res.json(generateEnergyConsumption());
});

router.get('/equipment-status', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /equipment-status at ${new Date().toISOString()}`);
  res.json(generateEquipmentStatus());
});

router.get('/material-consumption', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /material-consumption at ${new Date().toISOString()}`);
  res.json(generateMaterialConsumption());
});

router.get('/environmental-metrics', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /environmental-metrics at ${new Date().toISOString()}`);
  res.json(generateEnvironmentalMetrics());
});

router.get('/alarm-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /alarm-data at ${new Date().toISOString()}`);
  res.json(generateAlarmData());
});

router.get('/production-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /production-data at ${new Date().toISOString()}`);
  res.json(generateProductionData());
});

router.get('/temperature-trend', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /temperature-trend at ${new Date().toISOString()}`);
  res.json(generateTemperatureTrend());
});

router.get('/quality-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /quality-data at ${new Date().toISOString()}`);
  res.json(generateQualityData());
});

router.get('/safety-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /safety-data at ${new Date().toISOString()}`);
  res.json(generateSafetyData());
});

router.get('/maintenance-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /maintenance-data at ${new Date().toISOString()}`);
  res.json(generateMaintenanceData());
});

router.get('/performance-data', (req: Request, res: Response) => {
  console.log(`[Mock API] GET /performance-data at ${new Date().toISOString()}`);
  res.json(generatePerformanceData());
});

export default router;
