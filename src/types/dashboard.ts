export interface DashboardConfig {
  version: string;
  metadata: DashboardMetadata;
  navigation: NavigationConfig;
  pages: PageConfig[];
  sharedDataSources?: DataSourceConfig[];
  globalInteractions?: InteractionRule[];
  theme?: ThemeConfig;
  permissions?: PermissionConfig;
}

export interface DashboardMetadata {
  title: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
  author?: string;
  tags?: string[];
}

export interface NavigationConfig {
  type: 'tabs' | 'sidebar' | 'breadcrumb' | 'dropdown' | 'none';
  position: 'top' | 'left' | 'right' | 'bottom';
  defaultPage: string;
  persistState?: boolean;
  animation?: NavigationAnimation;
}

export interface NavigationAnimation {
  type: 'slide' | 'fade' | 'zoom' | 'none';
  duration: number;
}

export interface PageConfig {
  id: string;
  title: string;
  description?: string;
  icon?: string;
  order?: number;
  hidden?: boolean;
  roles?: string[];
  layout: LayoutConfig;
  plugins: PluginInstanceConfig[];
  dataSources?: DataSourceConfig[];
  interactions?: InteractionRule[];
  styles?: StyleConfig;
  transition?: PageTransition;
  cache?: PageCacheConfig;
}

export interface LayoutConfig {
  type: 'grid' | 'flex' | 'freeform' | 'responsive' | 'css-grid';
  gridColumns?: number;
  gridRows?: number;
  gap?: number;
  breakpoints?: Breakpoints;
  responsive?: ResponsiveConfig;
}

export interface Breakpoints {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

export interface ResponsiveConfig {
  enabled: boolean;
  mobileFirst: boolean;
}

export interface PluginInstanceConfig {
  id: string;
  type: PluginType;
  pluginId: string;
  version?: string;
  position: PluginPosition;
  dataBinding?: DataBindingConfig;
  config?: Record<string, any>;
  styles?: Record<string, any>;
  crossPage?: CrossPageConfig;
  interactions?: PluginInteractions;
  visibility?: VisibilityConfig;
}

export type PluginType = 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation' | 'static' | 'visualization';

export interface PluginPosition {
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
}

export interface DataBindingConfig {
  sourceId: string;
  scope: 'page' | 'global' | 'session';
  query?: Record<string, any>;
  transformations?: DataTransformation[];
  refreshStrategy?: RefreshStrategy;
}

export interface DataTransformation {
  type: string;
  config: Record<string, any>;
}

export interface RefreshStrategy {
  onPageLoad: boolean;
  onInterval?: number;
  onEvent?: string;
}

export interface CrossPageConfig {
  sharedState: boolean;
  persistData: boolean;
  syncAcrossPages?: string[];
}

export interface PluginInteractions {
  onClick?: InteractionAction;
  onHover?: InteractionAction;
  onDataUpdate?: InteractionAction;
  onPageChange?: InteractionAction;
  crossPage?: CrossPageInteraction[];
}

export interface InteractionAction {
  type: 'filter' | 'highlight' | 'navigate' | 'modal' | 'api-call' | 'pageChange' | 'dataRefresh';
  target?: string;
  targetPage?: string;
  parameters?: Record<string, any>;
  animation?: string;
}

export interface CrossPageInteraction {
  targetPage: string;
  action: InteractionAction;
}

export interface VisibilityConfig {
  conditions: VisibilityCondition[];
  animation?: string;
}

export interface VisibilityCondition {
  type: 'role' | 'data' | 'time' | 'device';
  expression: string;
}

export interface DataSourceConfig {
  id: string;
  type: 'http' | 'websocket' | 'database' | 'file' | 'mock' | 'hybrid';
  scope: 'global' | 'page' | 'session';
  endpoint?: string;
  authentication?: Record<string, any>;
  refreshInterval?: number;
  cache?: CacheConfig;
  pageSpecific?: Record<string, PageSpecificConfig>;
}

export interface CacheConfig {
  enabled: boolean;
  strategy?: string;
  maxAge?: number;
}

export interface PageSpecificConfig {
  query: Record<string, any>;
  transformations: DataTransformation[];
}

export interface InteractionRule {
  id: string;
  type: 'pageNavigation' | 'dataSync' | 'stateSharing' | 'eventForwarding';
  source: InteractionSource;
  target: InteractionTarget;
  conditions?: any[];
  persist?: boolean;
}

export interface InteractionSource {
  page?: string;
  plugin?: string;
  event: string;
}

export interface InteractionTarget {
  page?: string;
  plugin?: string;
  action: string;
}

export interface ThemeConfig {
  name: string;
  inherit?: boolean;
  variables?: Record<string, any>;
}

export interface PermissionConfig {
  roles: Record<string, string[]>;
}

export interface StyleConfig {
  [key: string]: any;
}

export interface PageTransition {
  effect: 'fade' | 'slide-left' | 'slide-right' | 'zoom' | 'none';
  duration: number;
}

export interface PageCacheConfig {
  enabled: boolean;
  strategy: 'auto' | 'manual' | 'none';
  maxAge?: number;
}

export interface UnifiedDataResponse {
  data: any[];
  schema?: Record<string, any>;
  metadata: {
    source: string;
    timestamp: number;
    [key: string]: any;
  };
  errors?: string[];
}
