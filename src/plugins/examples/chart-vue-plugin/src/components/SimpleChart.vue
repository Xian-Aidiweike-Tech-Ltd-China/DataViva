<template>
  <div class="chart-container" :style="containerStyle as any">
    <h3 v-if="config.title" class="chart-title">{{ config.title }}</h3>
    
    <div class="chart-content" ref="chartContainer">
      <!-- Bar Chart -->
      <div v-if="config.chartType === 'bar'" class="bar-chart">
        <div 
          v-for="(item, index) in chartData" 
          :key="index"
          class="bar-item"
        >
          <div class="bar-label">{{ item.label || item.name || `Item ${index + 1}` }}</div>
          <div class="bar-wrapper">
            <div 
              class="bar" 
              :style="{
                width: `${getBarWidth(item.value)}%`,
                backgroundColor: getBarColor(index)
              }"
            >
              <span class="bar-value">{{ formatValue(item.value) }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Line Chart -->
      <div v-else-if="config.chartType === 'line'" class="line-chart">
        <svg :width="chartWidth" :height="chartHeight" class="line-svg">
          <polyline
            :points="getLinePoints()"
            fill="none"
            stroke="#409EFF"
            stroke-width="2"
          />
          <circle
            v-for="(point, index) in getLinePointsArray()"
            :key="index"
            :cx="point.x"
            :cy="point.y"
            r="4"
            fill="#409EFF"
          />
        </svg>
      </div>
      
      <!-- Pie Chart -->
      <div v-else-if="config.chartType === 'pie'" class="pie-chart">
        <svg :width="chartWidth" :height="chartHeight" class="pie-svg">
          <g :transform="`translate(${chartWidth / 2}, ${chartHeight / 2})`">
            <path
              v-for="(slice, index) in getPieSlices()"
              :key="index"
              :d="slice.path"
              :fill="slice.color"
              :stroke="'#fff'"
              stroke-width="2"
            />
          </g>
        </svg>
      </div>
    </div>
    
    <!-- Legend -->
    <div v-if="config.showLegend && chartData.length > 0" class="chart-legend">
      <div 
        v-for="(item, index) in chartData" 
        :key="index"
        class="legend-item"
      >
        <span 
          class="legend-color" 
          :style="{ backgroundColor: getBarColor(index) }"
        ></span>
        <span class="legend-label">{{ item.label || item.name || `Item ${index + 1}` }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';

const props = defineProps<{
  config: {
    title?: string;
    chartType?: 'bar' | 'line' | 'pie';
    colors?: string[];
    showLegend?: boolean;
  };
  data: any;
}>();

const chartContainer = ref<HTMLElement | null>(null);
const chartWidth = ref(400);
const chartHeight = ref(300);

// Extract chart data from props
const chartData = computed(() => {
  if (!props.data) return [];
  
  // Handle array data
  if (Array.isArray(props.data)) {
    return props.data.map((item: any, index: number) => {
      if (typeof item === 'number') {
        return { label: `Item ${index + 1}`, value: item };
      }
      return {
        label: item.label || item.name || item.category || `Item ${index + 1}`,
        value: item.value || item.data || item.y || 0
      };
    });
  }
  
  // Handle object data
  if (typeof props.data === 'object') {
    if (props.data.series) {
      return props.data.series;
    }
    if (props.data.data) {
      return Array.isArray(props.data.data) ? props.data.data : [];
    }
  }
  
  return [];
});

// Get max value for scaling
const maxValue = computed(() => {
  if (chartData.value.length === 0) return 1;
  return Math.max(...chartData.value.map((item: any) => item.value || 0), 1);
});

// Container style
const containerStyle = computed(() => ({
  width: '100%',
  height: '100%',
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px'
}));

// Get bar width percentage
const getBarWidth = (value: number): number => {
  if (maxValue.value === 0) return 0;
  return (value / maxValue.value) * 100;
};

// Get bar color
const getBarColor = (index: number): string => {
  const colors = props.config.colors || ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399'];
  return colors[index % colors.length];
};

// Format value
const formatValue = (value: number): string => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
};

// Line chart points
const getLinePoints = (): string => {
  if (chartData.value.length === 0) return '';
  
  const points = chartData.value.map((item: any, index: number) => {
    const x = (index / (chartData.value.length - 1 || 1)) * chartWidth.value;
    const y = chartHeight.value - ((item.value || 0) / maxValue.value) * chartHeight.value;
    return `${x},${y}`;
  });
  
  return points.join(' ');
};

const getLinePointsArray = () => {
  if (chartData.value.length === 0) return [];
  
  return chartData.value.map((item: any, index: number) => {
    const x = (index / (chartData.value.length - 1 || 1)) * chartWidth.value;
    const y = chartHeight.value - ((item.value || 0) / maxValue.value) * chartHeight.value;
    return { x, y };
  });
};

// Pie chart slices
const getPieSlices = () => {
  if (chartData.value.length === 0) return [];
  
  const total = chartData.value.reduce((sum: number, item: any) => sum + (item.value || 0), 0);
  if (total === 0) return [];
  
  const radius = Math.min(chartWidth.value, chartHeight.value) / 2 - 20;
  let currentAngle = -Math.PI / 2;
  
  return chartData.value.map((item: any, index: number) => {
    const value = item.value || 0;
    const angle = (value / total) * 2 * Math.PI;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    
    const x1 = Math.cos(startAngle) * radius;
    const y1 = Math.sin(startAngle) * radius;
    const x2 = Math.cos(endAngle) * radius;
    const y2 = Math.sin(endAngle) * radius;
    
    const largeArc = angle > Math.PI ? 1 : 0;
    
    const path = `M 0,0 L ${x1},${y1} A ${radius},${radius} 0 ${largeArc},1 ${x2},${y2} Z`;
    
    currentAngle = endAngle;
    
    return {
      path,
      color: getBarColor(index)
    };
  });
};

// Handle resize
const handleResize = () => {
  if (chartContainer.value) {
    chartWidth.value = chartContainer.value.clientWidth || 400;
    chartHeight.value = Math.min(chartContainer.value.clientHeight || 300, 300);
  }
};

onMounted(() => {
  handleResize();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style scoped>
.chart-container {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.chart-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.chart-content {
  flex: 1;
  min-height: 200px;
}

/* Bar Chart Styles */
.bar-chart {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

.bar-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bar-label {
  min-width: 80px;
  font-size: 14px;
  color: #666;
}

.bar-wrapper {
  flex: 1;
  height: 32px;
  background: #f5f5f5;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

.bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 8px;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.bar-value {
  color: white;
  font-size: 12px;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

/* Line Chart Styles */
.line-chart {
  width: 100%;
  height: 100%;
}

.line-svg {
  width: 100%;
  height: 100%;
}

/* Pie Chart Styles */
.pie-chart {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pie-svg {
  width: 100%;
  height: 100%;
}

/* Legend Styles */
.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid #e0e0e0;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 2px;
}

.legend-label {
  font-size: 14px;
  color: #666;
}
</style>

