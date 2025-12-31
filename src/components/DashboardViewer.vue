<template>
  <div class="dashboard-viewer">
    <!-- Validation warnings banner -->
    <div v-if="visibleWarnings.length > 0" class="validation-warnings-banner">
      <div class="validation-warnings-content">
        <div class="validation-warnings-header">
          <span class="validation-warnings-icon">⚠️</span>
          <span class="validation-warnings-title">Dashboard Validation Warnings ({{ visibleWarnings.length }})</span>
          <button @click="dismissWarnings" class="validation-warnings-dismiss" title="Dismiss">×</button>
        </div>
        <div class="validation-warnings-list">
          <div 
            v-for="(warning, index) in visibleWarnings" 
            :key="index"
            class="validation-warning-item"
          >
            <span class="validation-warning-path">{{ warning.path || 'root' }}:</span>
            <span class="validation-warning-message">{{ formatWarningMessage(warning) }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="!dashboard" class="empty-state">
      <p>No dashboard loaded. Please load a dashboard configuration.</p>
      <button @click="loadExampleDashboard" class="btn btn-primary">
        Load Example Dashboard
      </button>
    </div>
    
    <div v-else class="dashboard-container" :style="getDashboardContainerStyle()">
      <!-- Global modals layer - persists across page switches (modal plugin teleports to #modal-root) -->
      <div
        v-if="(dashboard as any)?.modals && (dashboard as any).modals.length"
        class="dashboard-global-modals"
        style="position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none;"
      >
        <plugin-renderer
          v-for="modal in (dashboard as any).modals"
          :key="`global-modal-${modal.id}`"
          :plugin-id="modal.pluginId"
          :config="{ ...(modal.config || {}), id: modal.id }"
          :data-binding="modal.dataBinding"
          :theme="dashboard?.theme"
          :allow-pointer-events="true"
        />
      </div>

      <!-- Global background layer - persists across page switches -->
      <div 
        v-if="dashboard?.globalBackground"
        class="dashboard-global-background"
        :style="getGlobalBackgroundStyle()"
      >
        <div
          v-if="dashboard.globalBackground.pluginId"
          class="global-background-plugin-container"
        >
          <plugin-renderer
            :plugin-id="dashboard.globalBackground.pluginId"
            :config="dashboard.globalBackground.config"
            :theme="dashboard?.theme"
            :allow-pointer-events="true"
            :key="`global-background`"
            @plugin-event="handleGlobalBackgroundEvent"
          />
        </div>
        <!-- Global decorative panels -->
        <div
          v-for="panel in dashboard.globalBackground.decorativePanels"
          :key="`global-panel-${panel.id}`"
          class="decorative-panel"
          :style="getDecorativePanelStyle(panel, true)"
        >
          <div v-if="panel.content" class="decorative-panel-content" v-html="getDecorativePanelContent(panel)"></div>
        </div>
      </div>
      
      <!-- Page-specific background layer - changes with page -->
      <div 
        v-if="currentPage?.background"
        class="dashboard-page-background"
        :style="getPageBackgroundStyle(currentPage)"
      >
        <!-- Only render plugin container if background is an object (not a string) -->
        <div v-if="typeof currentPage.background !== 'string' && currentPage.background.pluginId" class="page-background-plugin-container">
          <plugin-renderer
            :plugin-id="currentPage.background.pluginId || ''"
            :config="currentPage.background.config"
            :theme="dashboard?.theme"
            :allow-pointer-events="true"
            :key="`${currentPage.id}-background`"
            @plugin-event="handlePageBackgroundEvent"
          />
        </div>
        <!-- Page decorative panels -->
        <div
          v-if="typeof currentPage.background !== 'string' && currentPage.background.decorativePanels"
          v-for="panel in currentPage.background.decorativePanels"
          :key="`page-panel-${panel.id}`"
          class="decorative-panel"
          :style="getDecorativePanelStyle(panel, false)"
        >
          <div v-if="panel.content" class="decorative-panel-content" v-html="getDecorativePanelContent(panel)"></div>
        </div>
      </div>
      
      <div class="dashboard-grid-layout" :style="getDashboardGridStyle()">
        <!-- Global grid net div for debugging (showGrid) - only shown when showGrid is true -->
        <div
          v-if="getGlobalGridNetStyle()"
          class="grid-net"
          :style="getGlobalGridNetStyle()"
        />

        <!-- UnifiedPosition navigation (grid/absolute object positioning) -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && typeof dashboard.navigation.position === 'object'"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Global header - visible on all pages -->
        <div 
          v-if="dashboard?.header"
          class="dashboard-header-layout"
          :style="getHeaderStyle(dashboard.header)"
        >
          <!-- New: Three-section structure (left, center, right) -->
          <template v-if="usesSections(dashboard.header)">
            <!-- Left section -->
            <div 
              v-if="shouldRenderLeftSection(dashboard.header)"
              class="header-section header-section-left"
              :style="getHeaderSectionStyle(dashboard.header.sections?.left, dashboard.header, 'left')"
            >
              <!-- Render section items (plugins/components) -->
              <template v-if="getSectionItems(dashboard.header.sections?.left).length">
                <div
                  v-for="child in getSectionItems(dashboard.header.sections?.left)"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <DashboardNavigation
                    v-if="child.type !== 'component' && child.pluginId === 'navigation' && ((child.config as any) || dashboard.navigation)"
                    :navigation="{
                      ...(((child.config as any) || dashboard.navigation) as any),
                      position: 'none',
                      styles: {
                        ...((((child.config as any) || dashboard.navigation) as any)?.styles || {}),
                        ...((child as any)?.styles || {}),
                        position: 'relative',
                        top: 'auto',
                        right: 'auto',
                        bottom: 'auto',
                        left: 'auto',
                        transform: 'none'
                      }
                    }"
                    :pages="visiblePages"
                    :current-page-id="currentPageId"
                    :switch-page="switchPage"
                    :get-navigation-style="getNavigationStyle"
                    :get-tab-style="getTabStyle"
                    :get-button-type="getButtonType"
                    :get-button-style="getButtonStyle"
                    :get-custom-button-style="getCustomButtonStyle"
                    :get-custom-navigation-content="getCustomNavigationContent"
                    :handle-custom-nav-click="handleCustomNavClick"
                    :handle-custom-button="handleCustomButton"
                  />

                  <template v-else-if="child.type === 'component'">
                    <HeaderTitle
                      v-if="child.componentId === 'title'"
                      :text="(child.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                      :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderDescription
                      v-else-if="child.componentId === 'description'"
                      :text="(child.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                      :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderTitleGroup
                      v-else-if="child.componentId === 'title-group'"
                      :style="getTitleGroupStyle(child as any)"
                    >
                      <template v-for="groupChild in ((child as any).children || [])" :key="groupChild.id">
                        <HeaderTitle
                          v-if="groupChild.type === 'component' && groupChild.componentId === 'title'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                          :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                        <HeaderDescription
                          v-else-if="groupChild.type === 'component' && groupChild.componentId === 'description'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                          :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                      </template>
                    </HeaderTitleGroup>
                    <HeaderLogo
                      v-else-if="child.componentId === 'logo'"
                      :src="(child.config as any)?.src ?? dashboard.header.logo?.src"
                      :alt="(child.config as any)?.alt ?? dashboard.header.logo?.alt ?? 'Logo'"
                      :style="{ ...(getLogoStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <div
                      v-else
                      :style="normalizeInlineStyles((child.styles as any) || {})"
                    >
                      {{ (child.config as any)?.text ?? '' }}
                    </div>
                  </template>
                  
                  <plugin-renderer
                    v-else-if="child.pluginId"
                    :plugin-id="child.pluginId"
                    :config="child.config"
                    :data-binding="child.dataBinding"
                    :theme="dashboard.theme"
                    :allow-pointer-events="true"
                    :key="`header-left-${child.id}`"
                    @plugin-event="handlePluginEvent"
                  />
                </div>
              </template>
            </div>
            
            <!-- Center section - renders when it has content -->
            <div 
              v-if="shouldRenderCenterSection(dashboard.header)"
              class="header-section header-section-center"
              :style="getHeaderSectionStyle(getCenterSection(dashboard.header), dashboard.header, 'center')"
            >
              <!-- Render section items (plugins/components) -->
              <template v-if="getSectionItems(getCenterSection(dashboard.header)).length">
                <div
                  v-for="child in getSectionItems(getCenterSection(dashboard.header))"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <DashboardNavigation
                    v-if="child.type !== 'component' && child.pluginId === 'navigation' && ((child.config as any) || dashboard.navigation)"
                    :navigation="{
                      ...(((child.config as any) || dashboard.navigation) as any),
                      position: 'none',
                      styles: {
                        ...((((child.config as any) || dashboard.navigation) as any)?.styles || {}),
                        ...((child as any)?.styles || {}),
                        position: 'relative',
                        top: 'auto',
                        right: 'auto',
                        bottom: 'auto',
                        left: 'auto',
                        transform: 'none'
                      }
                    }"
                    :pages="visiblePages"
                    :current-page-id="currentPageId"
                    :switch-page="switchPage"
                    :get-navigation-style="getNavigationStyle"
                    :get-tab-style="getTabStyle"
                    :get-button-type="getButtonType"
                    :get-button-style="getButtonStyle"
                    :get-custom-button-style="getCustomButtonStyle"
                    :get-custom-navigation-content="getCustomNavigationContent"
                    :handle-custom-nav-click="handleCustomNavClick"
                    :handle-custom-button="handleCustomButton"
                  />

                  <template v-else-if="child.type === 'component'">
                    <HeaderTitle
                      v-if="child.componentId === 'title'"
                      :text="(child.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                      :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderDescription
                      v-else-if="child.componentId === 'description'"
                      :text="(child.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                      :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderTitleGroup
                      v-else-if="child.componentId === 'title-group'"
                      :style="getTitleGroupStyle(child as any)"
                    >
                      <template v-for="groupChild in ((child as any).children || [])" :key="groupChild.id">
                        <HeaderTitle
                          v-if="groupChild.type === 'component' && groupChild.componentId === 'title'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                          :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                        <HeaderDescription
                          v-else-if="groupChild.type === 'component' && groupChild.componentId === 'description'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                          :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                      </template>
                    </HeaderTitleGroup>
                    <HeaderLogo
                      v-else-if="child.componentId === 'logo'"
                      :src="(child.config as any)?.src ?? dashboard.header.logo?.src"
                      :alt="(child.config as any)?.alt ?? dashboard.header.logo?.alt ?? 'Logo'"
                      :style="{ ...(getLogoStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <div
                      v-else
                      :style="normalizeInlineStyles((child.styles as any) || {})"
                    >
                      {{ (child.config as any)?.text ?? '' }}
                    </div>
                  </template>
                  
                  <plugin-renderer
                    v-else-if="child.pluginId"
                    :plugin-id="child.pluginId"
                    :config="child.config"
                    :data-binding="child.dataBinding"
                    :theme="dashboard.theme"
                    :allow-pointer-events="true"
                    :key="`header-center-${child.id}`"
                    @plugin-event="handlePluginEvent"
                  />
                </div>
              </template>
            </div>
            
            <!-- Right section -->
            <div 
              v-if="shouldRenderRightSection(dashboard.header)"
              class="header-section header-section-right"
              :style="getHeaderSectionStyle(getRightSection(dashboard.header), dashboard.header, 'right')"
            >
              <!-- Render section items (plugins/components) -->
              <template v-if="getSectionItems(getRightSection(dashboard.header)).length">
                <div
                  v-for="child in getSectionItems(getRightSection(dashboard.header))"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <DashboardNavigation
                    v-if="child.type !== 'component' && child.pluginId === 'navigation'"
                    :navigation="{
                      ...(((child.config as any) || dashboard.navigation) as any),
                      position: 'none',
                      styles: {
                        ...((((child.config as any) || dashboard.navigation) as any)?.styles || {}),
                        ...((child as any)?.styles || {}),
                        position: 'relative',
                        top: 'auto',
                        right: 'auto',
                        bottom: 'auto',
                        left: 'auto',
                        transform: 'none'
                      }
                    }"
                    :pages="visiblePages"
                    :current-page-id="currentPageId"
                    :switch-page="switchPage"
                    :get-navigation-style="getNavigationStyle"
                    :get-tab-style="getTabStyle"
                    :get-button-type="getButtonType"
                    :get-button-style="getButtonStyle"
                    :get-custom-button-style="getCustomButtonStyle"
                    :get-custom-navigation-content="getCustomNavigationContent"
                    :handle-custom-nav-click="handleCustomNavClick"
                    :handle-custom-button="handleCustomButton"
                  />

                  <template v-else-if="child.type === 'component'">
                    <HeaderTitle
                      v-if="child.componentId === 'title'"
                      :text="(child.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                      :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderDescription
                      v-else-if="child.componentId === 'description'"
                      :text="(child.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                      :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <HeaderTitleGroup
                      v-else-if="child.componentId === 'title-group'"
                      :style="getTitleGroupStyle(child as any)"
                    >
                      <template v-for="groupChild in ((child as any).children || [])" :key="groupChild.id">
                        <HeaderTitle
                          v-if="groupChild.type === 'component' && groupChild.componentId === 'title'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                          :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                        <HeaderDescription
                          v-else-if="groupChild.type === 'component' && groupChild.componentId === 'description'"
                          :text="(groupChild.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                          :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                        />
                      </template>
                    </HeaderTitleGroup>
                    <HeaderLogo
                      v-else-if="child.componentId === 'logo'"
                      :src="(child.config as any)?.src ?? dashboard.header.logo?.src"
                      :alt="(child.config as any)?.alt ?? dashboard.header.logo?.alt ?? 'Logo'"
                      :style="{ ...(getLogoStyle(dashboard.header) as any), ...normalizeInlineStyles((child.styles as any) || {}) }"
                    />
                    <div
                      v-else
                      :style="normalizeInlineStyles((child.styles as any) || {})"
                    >
                      {{ (child.config as any)?.text ?? '' }}
                    </div>
                  </template>
                  
                  <!-- Render other plugins normally -->
                  <plugin-renderer
                    v-else-if="child.pluginId"
                    :plugin-id="child.pluginId"
                    :config="child.config"
                    :data-binding="child.dataBinding"
                    :theme="dashboard.theme"
                    :allow-pointer-events="true"
                    :key="`header-right-${child.id}`"
                    @plugin-event="handlePluginEvent"
                  />
                </div>
              </template>
            </div>
          </template>
          
          <!-- Legacy: Original structure (logo, title, description, children) -->
          <template v-else>
            <template v-if="dashboard.header.children && dashboard.header.children.length">
              <div
                v-for="child in dashboard.header.children"
                :key="child.id"
                class="header-child"
                :style="getHeaderChildStyle(child)"
              >
                <template v-if="(child as any).type === 'component'">
                  <HeaderTitle
                    v-if="(child as any).componentId === 'title'"
                    :text="((child as any).config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                    :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((((child as any).styles as any) || {}) as any) }"
                  />
                  <HeaderDescription
                    v-else-if="(child as any).componentId === 'description'"
                    :text="((child as any).config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                    :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((((child as any).styles as any) || {}) as any) }"
                  />
                  <HeaderTitleGroup
                    v-else-if="(child as any).componentId === 'title-group'"
                    :style="getTitleGroupStyle(child as any)"
                  >
                    <template v-for="groupChild in (((child as any).children || []) as any[])" :key="groupChild.id">
                      <HeaderTitle
                        v-if="groupChild.type === 'component' && groupChild.componentId === 'title'"
                        :text="(groupChild.config as any)?.text ?? (dashboard.header.title ?? dashboard.metadata.title)"
                        :style="{ ...(getTitleStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                      />
                      <HeaderDescription
                        v-else-if="groupChild.type === 'component' && groupChild.componentId === 'description'"
                        :text="(groupChild.config as any)?.text ?? (dashboard.header.description ?? dashboard.metadata.description)"
                        :style="{ ...(getDescriptionStyle(dashboard.header) as any), ...normalizeInlineStyles((((groupChild as any).styles as any) || ((groupChild as any).style as any) || {}) as any) }"
                      />
                    </template>
                  </HeaderTitleGroup>
                  <HeaderLogo
                    v-else-if="(child as any).componentId === 'logo'"
                    :src="(((child as any).config as any)?.src ?? dashboard.header.logo?.src)"
                    :alt="(((child as any).config as any)?.alt ?? dashboard.header.logo?.alt ?? 'Logo')"
                    :style="{ ...(getLogoStyle(dashboard.header) as any), ...normalizeInlineStyles((((child as any).styles as any) || {}) as any) }"
                  />
                  <div
                    v-else
                    :style="normalizeInlineStyles((((child as any).styles as any) || {}) as any)"
                  >
                    {{ ((child as any).config as any)?.text ?? '' }}
                  </div>
                </template>

                <plugin-renderer
                  v-else
                  :plugin-id="(child as any).pluginId"
                  :config="(child as any).config"
                  :data-binding="(child as any).dataBinding"
                  :theme="dashboard.theme"
                  :allow-pointer-events="true"
                  :key="`header-${(child as any).id}`"
                  @plugin-event="handlePluginEvent"
                />
              </div>
            </template>
          </template>
        </div>
        
        <!-- Left sidebar navigation - visible on all pages -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && (dashboard.navigation.position === 'left' || dashboard.navigation.position === 'left-center')"
          :class="['dashboard-navigation', {
            'dashboard-navigation-left': dashboard.navigation.position === 'left',
            'dashboard-navigation-left-center': dashboard.navigation.position === 'left-center'
          }]"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Main content area - adjusts based on navigation position -->
        <div 
          class="dashboard-main-content"
          :class="{
            'has-left-nav': dashboard?.navigation && (dashboard.navigation.position === 'left' || dashboard.navigation.position === 'left-center'),
            'has-right-nav': dashboard?.navigation && (dashboard.navigation.position === 'right' || dashboard.navigation.position === 'right-center')
          }"
          :style="getMainContentStyle()"
        >
          <!-- Global navigation at top - visible on all pages -->
          <!-- Position navigation at top-center if position is 'top-center' or not specified -->
          <DashboardNavigation
            v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && (!dashboard.navigation.position || dashboard.navigation.position === 'top-center')"
            :navigation="dashboard.navigation"
            :pages="visiblePages"
            :current-page-id="currentPageId"
            :switch-page="switchPage"
            :get-navigation-style="getNavigationStyle"
            :get-tab-style="getTabStyle"
            :get-button-type="getButtonType"
            :get-button-style="getButtonStyle"
            :get-custom-button-style="getCustomButtonStyle"
            :get-custom-navigation-content="getCustomNavigationContent"
            :handle-custom-nav-click="handleCustomNavClick"
            :handle-custom-button="handleCustomButton"
          />
          
          <!-- Render all pages with their own grid layouts -->
          <DashboardPageContainer
            v-for="page in visiblePages"
            :key="`page-${page.id}`"
            :page="page"
            :is-active="page.id === currentPageId"
            :dashboard-update-key="dashboardUpdateKey"
            :theme="dashboard?.theme"
            :get-page-container-style="getPageContainerStyle"
            :get-page-layout-style="getPageLayoutStyle"
            :get-plugin-style="getPluginStyle"
            :get-grid-net-style="getGridNetStyle"
            :resolve-data-source="resolveDataSource"
            @plugin-event="handlePluginEvent"
          />
          
          <!-- Global navigation at bottom - visible on all pages -->
          <!-- Position navigation at bottom-center if position is 'bottom-center' -->
          <DashboardNavigation
            v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && dashboard.navigation.position === 'bottom-center'"
            class="dashboard-navigation dashboard-navigation-bottom-center"
            :navigation="dashboard.navigation"
            :pages="visiblePages"
            :current-page-id="currentPageId"
            :switch-page="switchPage"
            :get-navigation-style="getNavigationStyle"
            :get-tab-style="getTabStyle"
            :get-button-type="getButtonType"
            :get-button-style="getButtonStyle"
            :get-custom-button-style="getCustomButtonStyle"
            :get-custom-navigation-content="getCustomNavigationContent"
            :handle-custom-nav-click="handleCustomNavClick"
            :handle-custom-button="handleCustomButton"
          />
        </div>
        
        <!-- Right sidebar navigation - visible on all pages -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && (dashboard.navigation.position === 'right' || dashboard.navigation.position === 'right-center')"
          :class="['dashboard-navigation', {
            'dashboard-navigation-right': dashboard.navigation.position === 'right',
            'dashboard-navigation-right-center': dashboard.navigation.position === 'right-center'
          }]"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Corner navigation positions -->
        <!-- Top-left corner navigation -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && dashboard.navigation.position === 'top-left'"
          class="dashboard-navigation dashboard-navigation-top-left"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Top-right corner navigation -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && dashboard.navigation.position === 'top-right'"
          class="dashboard-navigation dashboard-navigation-top-right"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Bottom-left corner navigation -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && dashboard.navigation.position === 'bottom-left'"
          class="dashboard-navigation dashboard-navigation-bottom-left"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
        
        <!-- Bottom-right corner navigation -->
        <DashboardNavigation
          v-if="dashboard?.navigation && dashboard.navigation.type !== 'none' && dashboard.navigation.position === 'bottom-right'"
          class="dashboard-navigation dashboard-navigation-bottom-right"
          :navigation="dashboard.navigation"
          :pages="visiblePages"
          :current-page-id="currentPageId"
          :switch-page="switchPage"
          :get-navigation-style="getNavigationStyle"
          :get-tab-style="getTabStyle"
          :get-button-type="getButtonType"
          :get-button-style="getButtonStyle"
          :get-custom-button-style="getCustomButtonStyle"
          :get-custom-navigation-content="getCustomNavigationContent"
          :handle-custom-nav-click="handleCustomNavClick"
          :handle-custom-button="handleCustomButton"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue';
import { useDashboardStore } from '@/stores/dashboard';
import PluginRenderer from '@/components/PluginRenderer.vue';
import HeaderTitle from '@/components/ui/header/HeaderTitle.vue';
import HeaderDescription from '@/components/ui/header/HeaderDescription.vue';
import HeaderLogo from '@/components/ui/header/HeaderLogo.vue';
import HeaderTitleGroup from '@/components/ui/header/HeaderTitleGroup.vue';
import { eventBus } from '@/core/event-bus';
import type { DashboardConfig } from '@/types/dashboard';
import { useDashboardPages } from '@/composables/useDashboardPages';
import { useDashboardBackground } from '@/composables/useDashboardBackground';
import { useDashboardNavigation } from '@/composables/useDashboardNavigation';
import { useDashboardHeader } from '@/composables/useDashboardHeader';
import { toPx } from '@/composables/useDashboardHeader/helpers';
import DashboardNavigation from '@/components/DashboardNavigation.vue';
import DashboardPageContainer from '@/components/DashboardPageContainer.vue';

const dashboardStore = useDashboardStore();
const dashboard = computed<DashboardConfig | null>(() => dashboardStore.currentDashboard);
const validationWarnings = computed(() => dashboardStore.validationWarnings);
const dismissedWarnings = ref<number[]>([]);

watch(
  () => validationWarnings.value,
  () => {
    dismissedWarnings.value = [];
  },
  { deep: true }
);

// Filter out dismissed warnings
const visibleWarnings = computed(() => {
  return validationWarnings.value.filter((_, index) => !dismissedWarnings.value.includes(index));
});

function formatWarningMessage(warning: any): string {
  if (warning?.keyword === 'additionalProperties' && warning?.params?.additionalProperty) {
    return `${warning.message} (${warning.params.additionalProperty})`;
  }
  return warning?.message || '';
}

function dismissWarnings() {
  // Dismiss all warnings by adding all indices
  dismissedWarnings.value = validationWarnings.value.map((_, index) => index);
}

function normalizeInlineStyles(styles: Record<string, any> | undefined) {
  if (!styles) return {};

  const normalized: Record<string, any> = { ...styles };
  const lengthKeys = [
    'borderRadius',
    'borderWidth',
    'fontSize',
    'lineHeight',
    'letterSpacing',
    'gap',
    'rowGap',
    'columnGap',
    'padding',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'margin',
    'marginTop',
    'marginRight',
    'marginBottom',
    'marginLeft',
    'top',
    'right',
    'bottom',
    'left',
    'width',
    'height',
    'minWidth',
    'minHeight',
    'maxWidth',
    'maxHeight'
  ];

  for (const key of lengthKeys) {
    if (normalized[key] !== undefined) {
      normalized[key] = toPx(normalized[key]) ?? normalized[key];
    }
  }

  return normalized;
}

// Use composable for dashboard container style and other utilities
const dashboardPagesComposable = useDashboardPages(dashboard);
const getDashboardContainerStyleFromComposable = dashboardPagesComposable.getDashboardContainerStyle;
const getPageLayoutStyle = dashboardPagesComposable.getPageLayoutStyle;
const getPluginStyle = dashboardPagesComposable.getPluginStyle; // Use composable's getPluginStyle for flex layout support
const getGridNetStyle = dashboardPagesComposable.getGridNetStyle;
const currentPage = dashboardPagesComposable.currentPage;
const visiblePages = computed(() => dashboard.value?.pages.filter(p => !p.hidden) || []);
const resolveDataSource = dashboardPagesComposable.resolveDataSource;
const switchPage = dashboardPagesComposable.switchPage;
const dashboardUpdateKey = dashboardPagesComposable.dashboardUpdateKey;
const currentPageId = dashboardPagesComposable.currentPageId;

// Initialize page management
dashboardPagesComposable.initializePage();

// Use composable for background management with priority system
const backgroundComposable = useDashboardBackground(dashboard);
const getGlobalBackgroundStyle = backgroundComposable.getGlobalBackgroundStyle;
const getPageBackgroundStyle = backgroundComposable.getPageBackgroundStyle;
const getDecorativePanelStyle = backgroundComposable.getDecorativePanelStyle;
const getDecorativePanelContent = backgroundComposable.getDecorativePanelContent;
const handleGlobalBackgroundEvent = backgroundComposable.handleGlobalBackgroundEvent;
const handlePageBackgroundEvent = backgroundComposable.handlePageBackgroundEvent;

// Background-related functions are now provided by useDashboardBackground composable
// which applies priority: Dashboard JSON schema > Built-in theme > Default values

// Use composable for navigation management with priority system
const navigationComposable = useDashboardNavigation(dashboard, currentPageId, switchPage);
const getNavigationStyleFromComposable = navigationComposable.getNavigationStyle;
const getButtonType = navigationComposable.getButtonType;
const getButtonStyle = navigationComposable.getButtonStyle;
const getCustomButtonStyle = navigationComposable.getCustomButtonStyle;
const handleCustomButton = navigationComposable.handleCustomButton;
const getTabStyle = navigationComposable.getTabStyle;
const getCustomNavigationContent = navigationComposable.getCustomNavigationContent;
const handleCustomNavClick = navigationComposable.handleCustomNavClick;

// Use composable for header management with priority system
// Priority: Dashboard JSON schema > Built-in theme > Default values (from header-defaults.ts)
const headerComposable = useDashboardHeader(dashboard);
const getHeaderStyle = headerComposable.getHeaderStyle;
const usesSections = headerComposable.usesSections;
const getHeaderSectionStyle = headerComposable.getHeaderSectionStyle;
const getHeaderChildStyle = headerComposable.getHeaderChildStyle;
const getTitleStyle = headerComposable.getTitleStyle;
const getLogoStyle = headerComposable.getLogoStyle;
const getDescriptionStyle = headerComposable.getDescriptionStyle;
const getCenterSection = headerComposable.getCenterSection;
const getRightSection = headerComposable.getRightSection;
const shouldRenderLeftSection = headerComposable.shouldRenderLeftSection;
const shouldRenderCenterSection = headerComposable.shouldRenderCenterSection;
const shouldRenderRightSection = headerComposable.shouldRenderRightSection;

const getTitleGroupStyle = (node: any) => {
  const base: any = {
    display: 'flex',
    flexDirection: node?.flexDirection ?? 'column',
    justifyContent: node?.justifyContent ?? 'center',
    alignItems: node?.alignItems ?? 'center',
  };

  const custom = (node?.styles || node?.style) as any;
  if (custom) {
    Object.assign(base, custom);
  }
  return base;
};

const getSectionItems = (section: any): any[] => {
  const raw: any[] = section?.children || [];
  return (raw || [])
    .filter(Boolean)
    .map((item: any) => {
      // Backward compatibility:
      // - legacy plugin nodes may use `type: 'navigation' | 'visualization' | ...`
      // - new plugin nodes use `type: 'plugin'` and `pluginType` for category
      const legacyType = item?.type;
      if (legacyType && legacyType !== 'plugin' && legacyType !== 'component' && item?.pluginId) {
        return {
          ...item,
          pluginType: item?.pluginType ?? legacyType,
          type: 'plugin'
        };
      }
      return {
        ...item,
        type: item?.type ?? (item?.pluginId ? 'plugin' : 'component')
      };
    });
};

// Page container style is now provided by useDashboardPages composable
const getPageContainerStyle = dashboardPagesComposable.getPageContainerStyle;

// Style-related functions are now provided by useDashboardStyles composable
// (generateMultiLayerBackground, generateInnerShadow, getUnifiedPositionStyle)

// Dashboard container style - uses composable with priority system:
// Dashboard JSON schema > Built-in theme > Default values
const getDashboardContainerStyle = () => {
  return getDashboardContainerStyleFromComposable();
};

// Dashboard outer grid style is now provided by useDashboardPages composable
const getDashboardGridStyle = dashboardPagesComposable.getDashboardGridStyle;
const getGlobalGridNetStyle = dashboardPagesComposable.getGlobalGridNetStyle;

// Unified positioning utility function is now provided by useDashboardStyles composable
// (getUnifiedPositionStyle)

// Header-related functions are now provided by useDashboardHeader composable
// which applies priority: Dashboard JSON schema > Built-in theme > Default values (from header-defaults.ts)
// The composable ensures that defaults from header-defaults.ts are properly applied when no theme or config is provided.

// All header-related functions are now provided by useDashboardHeader composable
// (removed duplicate local implementations)

// Navigation style is now provided by useDashboardNavigation composable
// which applies priority: Dashboard JSON schema > Built-in theme > Default values
const getNavigationStyle = (navigationConfig: any) => {
  return getNavigationStyleFromComposable(navigationConfig);
};

// Get main content area style - adjusts grid positioning based on navigation position
// Note: For string positions (top, bottom, left, right, corners), navigation uses absolute positioning
// so main content doesn't need grid adjustments. Only UnifiedPosition objects use grid positioning.
const getMainContentStyle = () => {
  const style: any = {};
  const navPosition = dashboard.value?.navigation?.position;
  
  // Check if navigation uses UnifiedPosition object (grid positioning)
  const usesGridPositioning = navPosition && typeof navPosition === 'object' && 
    ('gridColumn' in navPosition || 'gridRow' in navPosition || 'x' in navPosition);
  
  if (usesGridPositioning) {
    // Only adjust grid positioning if navigation uses UnifiedPosition object
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    const numColumns = typeof gridConfig.columns === 'number' ? gridConfig.columns : 12;
    const navPos = navPosition as any;
    
    if (navPos.gridColumn || navPos.x !== undefined) {
      // Navigation uses grid column positioning - adjust main content
      if (navPos.gridColumn?.start !== undefined) {
        // Navigation starts at a specific column
        const navStartCol = navPos.gridColumn.start;
        const navSpan = navPos.gridColumn.span || (navPos.gridColumn.end ? navPos.gridColumn.end - navStartCol : 2);
        
        if (navStartCol === 1) {
          // Navigation on left - main content starts after navigation
          style['grid-column-start'] = navSpan + 1;
          style['grid-column-end'] = -1;
        } else if (navStartCol + navSpan > numColumns / 2) {
          // Navigation on right - main content ends before navigation
          style['grid-column-start'] = 1;
          style['grid-column-end'] = navStartCol;
        }
      } else if (navPos.x !== undefined) {
        // Legacy x,y positioning
        const navX = navPos.x || 0;
        const navW = navPos.w || 2;
        
        if (navX === 0) {
          // Navigation on left
          style['grid-column-start'] = navW + 1;
          style['grid-column-end'] = -1;
        } else if (navX + navW > numColumns / 2) {
          // Navigation on right
          style['grid-column-start'] = 1;
          style['grid-column-end'] = navX + 1;
        }
      }
    }
    
    // Set row positioning
    style['grid-row-start'] = 1;
    style['grid-row-end'] = -1;
  } else {
    // String positions use absolute positioning - main content spans full width
    // No grid adjustments needed
    style['grid-column-start'] = 1;
    style['grid-column-end'] = -1;
    style['grid-row-start'] = 1;
    style['grid-row-end'] = -1;
    
    // Adjust padding/margin for sidebars to prevent content overlap
    if (navPosition === 'left') {
      const sidebarWidth = dashboard.value?.navigation?.width || '200px';
      style.paddingLeft = typeof sidebarWidth === 'number' ? `${sidebarWidth}px` : sidebarWidth;
    } else if (navPosition === 'right') {
      const sidebarWidth = dashboard.value?.navigation?.width || '200px';
      style.paddingRight = typeof sidebarWidth === 'number' ? `${sidebarWidth}px` : sidebarWidth;
    }
  }
  
  return style;
};


// Page switching method is now provided by useDashboardPages composable

// Plugin style computation (same as GridLayout logic)
// getPluginStyle is now imported from useDashboardPages composable
// This ensures proper support for flex layout (position: relative) and other layout types
// The composable version handles:
// - Flex layout: position: relative, flex properties, margin for gap
// - Grid layout: grid positioning
// - Absolute layout: absolute positioning
// - Layout type detection: page layout > global layout > default (grid)

// Plugin event handler
const handlePluginEvent = (_event: any) => {
  // Handle plugin events as needed
};

// Page initialization is now handled by useDashboardPages composable's initializePage()

// Handle page navigation events
const handlePageNavigation = (pageId: string) => {
  if (dashboard.value?.pages.some(p => p.id === pageId)) {
    currentPageId.value = pageId;
  }
};

// Event handlers for dual background system are now provided by useDashboardBackground composable
// They can be extended in the composable if needed

// Global event handler to catch events that might need to be forwarded to background
const handleGlobalEvent = (event: Event) => {
  // Check if the event target is not a panel or interactive element
  const target = event.target as HTMLElement;
  const isPanelElement = target.closest('.grid-item');
  const isInteractiveElement = target.closest('button, input, select, textarea, a, [role="button"], [tabindex]');
  
  // If the event is not on a panel or interactive element, forward it to background
  if (!isPanelElement && !isInteractiveElement) {
    const eventType = event.type;
     eventBus.emit(`background:${eventType}`, event);
  }
};

eventBus.on('navigateToPage', handlePageNavigation);


// Example dashboard loading
const loadExampleDashboard = async () => {
  try {
    const exampleDashboard: DashboardConfig = {
      version: '0.1.0',
      metadata: {
        title: 'Example Dashboard',
        description: 'A sample dashboard to demonstrate the DataViva platform',
        createdAt: new Date().toISOString(),
        author: 'System'
      },
      navigation: {
        type: 'tabs',
        position: 'top-center',
        defaultPage: 'overview'
      },
      pages: [
        {
          id: 'overview',
          title: 'Overview',
          layout: {
            type: 'grid',
            gridColumns: 12,
            gap: 16
          },
          children: [
            // Will be populated with example plugins
          ]
        }
      ]
    };
    
    dashboardStore.setDashboard(exampleDashboard, false, false, []);
  } catch (error) {
    console.error('Failed to load example dashboard:', error);
    // Show error to user
  }
};

// Add global event listeners for background interaction
onMounted(() => {
  // Initialize current page ID to first page
  if (dashboard.value?.pages && dashboard.value.pages.length > 0) {
    currentPageId.value = dashboard.value.pages[0].id;
  }
  
  // Add global event listeners to catch events that should be forwarded to background
  document.addEventListener('click', handleGlobalEvent, true);
  document.addEventListener('mousemove', handleGlobalEvent, true);
  document.addEventListener('mousedown', handleGlobalEvent, true);
  document.addEventListener('mouseup', handleGlobalEvent, true);
  document.addEventListener('wheel', handleGlobalEvent, true);
  document.addEventListener('keydown', handleGlobalEvent, true);
  
  // Add global window resize listener to force chart resizing
  window.addEventListener('resize', handleGlobalWindowResize);
});

// Global window resize handler to force all charts to resize
const handleGlobalWindowResize = () => {
  // Find all chart containers and force them to resize
  const chartContainers = document.querySelectorAll('.plugin-renderer');
  chartContainers.forEach((container, _index) => {
    const pluginRenderer = container as HTMLElement;
    
    // Trigger a custom resize event on each container
    const resizeEvent = new CustomEvent('force-resize', {
      detail: { timestamp: Date.now() }
    });
    pluginRenderer.dispatchEvent(resizeEvent);
  });
  
  // Also emit a global resize event for all plugins
  eventBus.emit('global:resize', { timestamp: Date.now() });
};

// Cleanup event listeners
onUnmounted(() => {
  eventBus.off('navigateToPage', handlePageNavigation);
  
  // Remove global event listeners
  document.removeEventListener('click', handleGlobalEvent, true);
  document.removeEventListener('mousemove', handleGlobalEvent, true);
  document.removeEventListener('mousedown', handleGlobalEvent, true);
  document.removeEventListener('mouseup', handleGlobalEvent, true);
  document.removeEventListener('wheel', handleGlobalEvent, true);
  document.removeEventListener('keydown', handleGlobalEvent, true);
  
  // Remove window resize listener
  window.removeEventListener('resize', handleGlobalWindowResize);
});
</script>

<style scoped>
.dashboard-viewer {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
  padding: 2rem;
  color: #666;
}

.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative; /* Enable absolute positioning for background */
  background-color: transparent; /* Ensure container doesn't override page background */
}

/* Global background - persists across page switches */
.dashboard-global-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1; /* Lowest z-index */
  pointer-events: auto; /* Allow global background plugin to receive events */
}

.global-background-plugin-container {
  width: 100%;
  height: 100%;
  pointer-events: auto; /* Allow plugin to receive events */
  z-index: 1; /* Same as global background */
}

.global-background-plugin-container * {
  pointer-events: auto; /* Ensure plugin can receive events */
}

/* Page-specific background - changes with page */
.dashboard-page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2; /* Higher than global background */
  pointer-events: auto; /* Allow page background plugin to receive events */
}

.page-background-plugin-container {
  width: 100%;
  height: 100%;
  pointer-events: auto; /* Allow plugin to receive events */
  z-index: 2; /* Same as page background */
}

.page-background-plugin-container * {
  pointer-events: auto; /* Ensure plugin can receive events */
}

/* Configurable header layout */
.dashboard-header-layout {
  /* Note: flex-direction is set dynamically via inline styles (row for sections, column for legacy) */
  display: flex;
  justify-content: flex-start;
  min-height: 60px; /* Minimum height when height is auto */
  height: auto; /* Height is auto, based on content (can be overridden by inline style) */
  box-sizing: border-box; /* Include padding and border in height calculation */
  position: relative; /* Needed for absolute positioning of children */
  overflow: visible; /* Allow children to overflow if needed */
  /* Note: min-height: fit-content is set via inline style when height is auto */
  /* When explicit height is set via inline style, min-height is removed to respect the explicit height */
}

/* Header sections (left, center, right) */
.dashboard-header-layout .header-section {
  position: relative;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  flex-shrink: 1; /* Can shrink if needed */
  flex-grow: 0; /* Don't grow by default */
  flex-basis: auto; /* Auto basis */
}

.dashboard-header-layout .header-section-left {
  flex-grow: 0; /* Don't grow - use content width */
  flex-shrink: 0; /* Don't shrink - preserve logo space */
  flex-basis: auto;
  z-index: 1; /* Ensure left section appears above center */
}

.dashboard-header-layout .header-section-center {
  flex: 1 1 auto; /* Can grow and shrink - takes remaining space */
  min-width: 0; /* Allow shrinking below content size */
  z-index: 0; /* Lower z-index to ensure left/right sections appear above */
}

.dashboard-header-layout .header-section-right {
  flex-grow: 0; /* Don't grow - use content width */
  flex-shrink: 0; /* Don't shrink - preserve content space */
  flex-basis: auto;
  z-index: 1; /* Ensure right section appears above center */
}

.dashboard-header-layout .header-section-child {
  position: relative;
  min-width: 0;
  min-height: 0;
  line-height: 1;
  box-sizing: border-box;
}

/* Header children (legacy) */
.dashboard-header-layout .header-child {
  position: relative;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
}

.dashboard-header-layout * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

/* Header title item - ensure height matches h2 */
.header-title-item {
  display: flex;
  /* align-items and justify-content are set via inline styles from getHeaderTitleGridStyle */
  /* Default align-items: center is set in getHeaderTitleGridStyle if not specified */
  height: fit-content;
  min-height: 0;
  box-sizing: border-box;
  white-space: nowrap; /* Prevent title from wrapping */
}

.header-title-item h2 {
  margin: 0;
  padding: 0;
  line-height: 1.2;
  height: fit-content;
  white-space: nowrap; /* Prevent title text from wrapping */
}

.header-content {
  width: 100%;
  height: 100%;
  min-height: inherit;
  box-sizing: border-box;
}

.header-content h2 {
  margin: 0 0 0.125rem 0;
  color: var(--color-text-primary, #2d3748);
  font-size: 1.1rem;
}

.header-content p {
  margin: 0;
  color: #718096;
  font-size: 0.75rem;
}

/* Configurable navigation layout */
.dashboard-navigation-layout {
  display: flex;
  overflow-x: visible;
}

.dashboard-navigation-layout * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.tab-button {
  padding: 0.5rem 1rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  font-size: 0.8rem;
  color: #4a5568;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.tab-button:hover {
  color: #2b6cb0;
  background-color: #ebf8ff;
}

.tab-button.active {
  color: #2b6cb0;
  border-bottom-color: #2b6cb0;
  font-weight: 500;
}

/* Decorative panels */
.decorative-panel {
  pointer-events: none;
  overflow: hidden;
}

.decorative-panel-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dashboard-grid-layout {
  flex: 1;
  min-height: 0; /* Critical: allow flex item to shrink, but ensure it has height for absolutely positioned children */
  overflow-y: auto; /* Allow vertical scrolling when content exceeds viewport */
  overflow-x: hidden; /* Prevent horizontal scrolling - content should fit within container width */
  background-color: transparent; /* Make content area transparent to show background */
  position: relative; /* Required for absolutely positioned page-container children */
  z-index: 5; /* Ensure content appears above background but below header/nav */
  pointer-events: none; /* Allow events to pass through to background */
  box-sizing: border-box; /* Ensure padding doesn't cause overflow */
  /* Grid properties are now set dynamically via :style binding */
}

/* Grid item styles */
.grid-item {
  position: relative; /* Default to relative for flex/grid layouts */
  display: flex;
  flex-direction: column;
  min-height: 0; /* Critical: allow grid items to shrink to fit grid cell, preventing content from expanding row */
  overflow: hidden; /* Prevent content from expanding beyond grid cell */
  pointer-events: auto; /* Allow grid items to receive events */
  outline: none;
  background: transparent; /* Ensure no background shows through under panels */
  /* For grid layout: height: 100% and align-self: stretch are set via inline styles */
  /* For flex layout: flex properties are set via inline styles */
}

.grid-item .plugin-renderer {
  flex: 1 1 0%; /* Use flex to fill available space in column direction */
  min-height: 0; /* Allow shrinking inside grid cells; prevents grid rows from being forced taller */
  width: 100%;
  max-height: 100%; /* Prevent plugin-renderer from exceeding grid item height */
  overflow: hidden; /* Prevent content from expanding beyond grid item */
  /* Remove height: 100% - flex handles the height in column direction */
}

/* Allow events for interactive elements and plugins */
.dashboard-grid-layout button,
.dashboard-grid-layout input,
.dashboard-grid-layout select,
.dashboard-grid-layout textarea,
.dashboard-grid-layout a,
.dashboard-grid-layout [role="button"],
.dashboard-grid-layout [tabindex],
.dashboard-grid-layout .plugin-renderer {
  pointer-events: auto; /* Re-enable events for interactive elements and plugins */
}

.dashboard-grid-layout .plugin-renderer * {
  pointer-events: auto; /* Ensure plugin content can receive events */
}

/* Sidebar navigation styles */
.dashboard-navigation-left,
.dashboard-navigation-right,
.dashboard-navigation-left-center,
.dashboard-navigation-right-center {
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0; /* Allow flex shrinking */
}

/* Center-aligned side navigation */
.dashboard-navigation-left-center,
.dashboard-navigation-right-center {
  top: 50%;
  transform: translateY(-50%);
  height: auto;
  max-height: 80vh; /* Prevent it from touching screen edges */
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.dashboard-navigation-left-center {
  left: 0;
  border-top-right-radius: 12px;
  border-bottom-right-radius: 12px;
}

.dashboard-navigation-right-center {
  right: 0;
  border-top-left-radius: 12px;
  border-bottom-left-radius: 12px;
}

/* Corner navigation styles */
.dashboard-navigation-top-left,
.dashboard-navigation-top-right,
.dashboard-navigation-bottom-left,
.dashboard-navigation-bottom-right {
  overflow: visible; /* Allow content to overflow if needed */
  z-index: 10; /* Ensure corners appear above content */
  pointer-events: auto; /* Ensure navigation is interactive */
}

/* Right-aligned navigation styles - ensure all right positions align to page right edge */
/* Note: Navigation now uses absolute positioning for string positions, so these styles */
/* ensure proper alignment when using absolute positioning */
.dashboard-navigation-right,
.dashboard-navigation-top-right,
.dashboard-navigation-bottom-right {
  /* Absolute positioning handles alignment, but keep these for any edge cases */
}

/* Main content area styles */
.dashboard-main-content {
  min-height: 0; /* Allow flex shrinking */
  overflow: auto;
  display: flex;
  flex-direction: column;
}

.dashboard-main-content.has-left-nav {
  /* Content area adjusts when left nav is present */
}

.dashboard-main-content.has-right-nav {
  /* Content area adjusts when right nav is present */
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #4299e1;
  color: white;
  border: 1px solid #3182ce;
}

.btn-primary:hover {
  background-color: #3182ce;
}

/* Page visibility system for persistence */
.page-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  /* height is set via :style binding from getPageContainerStyle (defaults to 100vh) */
  transition: opacity 0.3s ease-in-out, visibility 0.3s ease-in-out;
  pointer-events: none; /* Allow events to pass through to background by default */
}

.page-visible {
  opacity: 1;
  visibility: visible;
  pointer-events: none; /* Still allow events to pass through to background */
}

.page-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.page-grid {
  width: 100%;
  /* height and minHeight are set via :style binding from getPageGridStyle (defaults to 100vh) */
  overflow-y: visible; /* Changed from auto to visible - let parent container handle scrolling */
  overflow-x: hidden; /* Prevent horizontal scrolling - content should fit within container width */
  box-sizing: border-box; /* Ensure padding doesn't cause overflow */
  pointer-events: none; /* Allow events to pass through to background */
  /* Note: display, gap, and other grid properties are set via :style binding */
  /* Do not override these properties here to ensure inline styles take precedence */
}

/* Only grid items with content should receive events */
.page-grid .grid-item:not(:empty) {
  pointer-events: auto;
}

/* Global and page backgrounds */
.global-background,
.page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

/* Page headers and navigation */
.page-header,
.page-navigation {
  position: absolute;
  pointer-events: auto;
}

.page-title {
  margin: 0;
  padding: 0;
  font-size: 18px;
  font-weight: 700;
  color: #1f1f1f;
  text-align: center;
}

/* Navigation button icon styles */
.nav-button-icon {
  margin-right: 0.5rem;
  font-size: 1em;
  display: inline-block;
  vertical-align: middle;
}

.nav-button-icon:only-child {
  margin-right: 0;
}

/* Validation warnings banner */
.validation-warnings-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10000;
  background-color: #fff3cd;
  border-bottom: 2px solid #ffc107;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  max-height: 50vh;
  overflow-y: auto;
}

.validation-warnings-content {
  padding: 12px 16px;
  max-width: 100%;
}

.validation-warnings-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-weight: 600;
  font-size: 14px;
  color: #856404;
}

.validation-warnings-icon {
  font-size: 18px;
}

.validation-warnings-title {
  flex: 1;
}

.validation-warnings-dismiss {
  background: none;
  border: none;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  color: #856404;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.validation-warnings-dismiss:hover {
  background-color: rgba(0, 0, 0, 0.1);
}

.validation-warnings-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.validation-warning-item {
  font-size: 13px;
  color: #856404;
  padding: 6px 12px;
  background-color: rgba(255, 255, 255, 0.5);
  border-radius: 4px;
  border-left: 3px solid #ffc107;
}

.validation-warning-path {
  font-weight: 600;
  margin-right: 8px;
}

.validation-warning-message {
  color: #856404;
}

/* Grid cell numbers when showGrid is enabled */
.page-grid.show-grid-numbers {
  position: relative;
}

.grid-cell-placeholder {
  position: relative;
  pointer-events: none;
  z-index: 1;
}

.grid-cell-number {
  position: absolute;
  top: 2px;
  left: 2px;
  font-size: 10px;
  font-weight: 600;
  color: rgba(0, 150, 255, 0.8);
  background: rgba(255, 255, 255, 0.7);
  padding: 2px 4px;
  border-radius: 2px;
  line-height: 1;
  font-family: 'Courier New', monospace;
  pointer-events: none;
  user-select: none;
  z-index: 1000;
}

/* Ensure grid items appear above placeholders */
.page-grid.show-grid-numbers .grid-item {
  position: relative;
  z-index: 10;
}
</style>
