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
            <span class="validation-warning-message">{{ warning.message }}</span>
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
      <!-- Global background layer - persists across page switches -->
      <div 
        v-if="dashboard?.globalBackground"
        class="dashboard-global-background"
        :style="getGlobalBackgroundStyle()"
      >
        <div class="global-background-plugin-container">
          <plugin-renderer
            :plugin-id="dashboard.globalBackground.pluginId || ''"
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
              <!-- Title (if configured to show in left section and no title in children) -->
              <div
                v-if="(dashboard.header.titleSection ?? 'center') === 'left' && dashboard.header.showTitle !== false && dashboard.metadata.title && !dashboard.header.sections?.left?.children?.some(c => c.id === 'header-title')"
                class="header-title-item"
                :style="getHeaderTitleGridStyle(dashboard.header)"
              >
                <h2 
                  :style="getTitleStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.title }}
                </h2>
              </div>
              <!-- Description (if configured to show in left section and no description in children) -->
              <div
                v-if="(dashboard.header.descriptionSection ?? 'center') === 'left' && dashboard.header.showDescription !== false && dashboard.metadata.description && !dashboard.header.sections?.left?.children?.some(c => c.id === 'header-description')"
                class="header-description-item"
                :style="getHeaderDescriptionGridStyle(dashboard.header)"
              >
                <p 
                  :style="getDescriptionStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.description }}
                </p>
              </div>
              <!-- Logo (if configured to show in left section and no logo in children) -->
              <div 
                v-if="(dashboard.header.logoSection ?? 'left') === 'left' && dashboard.header.showLogo !== false && dashboard.header.logo?.src && !dashboard.header.sections?.left?.children?.some(c => c.id === 'header-logo')"
                class="header-logo-item"
                :style="getHeaderLogoGridStyle(dashboard.header)"
              >
                <img 
                  :src="dashboard.header.logo.src"
                  :alt="dashboard.header.logo.alt || 'Logo'"
                  :style="getLogoStyle(dashboard.header)"
                />
              </div>
              <!-- Render children plugins -->
              <template v-if="dashboard.header.sections?.left?.children">
                <div
                  v-for="child in dashboard.header.sections.left.children"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <div
                    v-if="child.pluginId === 'navigation' || child.type === 'navigation'"
                    class="dashboard-navigation-layout"
                    :style="getNavigationStyle(child.config || dashboard.navigation)"
                  >
                    <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
                    <div v-if="(child.config?.type || dashboard.navigation?.type) === 'tabs' || (child.config?.type || dashboard.navigation?.type) === 'tab'" style="width: 100%;">
                      <n-tabs 
                        v-model:value="currentPageId"
                        :type="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.type || 'line'"
                        :size="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.size || 'medium'"
                        class="nav-tabs"
                        :style="getTabStyle()"
                      >
                        <n-tab-pane 
                          v-for="page in dashboard.pages" 
                          :key="page.id"
                          :name="page.id"
                          :tab="page.title"
                        />
                      </n-tabs>
                    </div>
                    
                    <!-- Render custom HTML content when navigation type is 'custom' -->
                    <div 
                      v-else-if="(child.config?.type || dashboard.navigation?.type) === 'custom'"
                      class="nav-custom"
                      :key="`custom-nav-${currentPageId}`"
                      v-html="getCustomNavigationContent(child.config || dashboard.navigation)"
                      @click="handleCustomNavClick"
                    ></div>
                    
                    <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
                    <template v-else>
                      <!-- Render page navigation buttons -->
                      <n-button 
                        v-for="page in dashboard.pages" 
                        :key="page.id"
                        @click="switchPage(page.id)"
                        :type="getButtonType(page.id)"
                        :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                        :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                        :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                        :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                        :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                        :style="getButtonStyle(page.id)"
                        class="nav-button"
                      >
                        <template v-if="page.icon">
                          <span class="nav-button-icon">{{ page.icon }}</span>
                        </template>
                        {{ page.title }}
                      </n-button>
                      
                      <!-- Render custom navigation buttons -->
                      <n-button 
                        v-for="btn in (child.config?.customButtons || dashboard.navigation?.customButtons)" 
                        :key="btn.id"
                        @click="handleCustomButton(btn)"
                        :disabled="btn.disabled"
                        :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                        :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                        :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                        :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                        :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                        :style="getCustomButtonStyle(btn)"
                        class="nav-button"
                      >
                        <template v-if="btn.icon">
                          <span class="nav-button-icon">{{ btn.icon }}</span>
                        </template>
                        {{ btn.label }}
                      </n-button>
                    </template>
                  </div>
                  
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
              <!-- Title (if configured to show in center section and no title in children) -->
              <div
                v-if="(dashboard.header.titleSection ?? 'center') === 'center' && dashboard.header.showTitle !== false && dashboard.metadata.title && !getCenterSection(dashboard.header).children?.some(c => c.id === 'header-title')"
                class="header-title-item"
                :style="getHeaderTitleGridStyle(dashboard.header)"
              >
                <h2 
                  :style="getTitleStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.title }}
                </h2>
              </div>
              <!-- Description (if configured to show in center section and no description in children) -->
              <div
                v-if="(dashboard.header.descriptionSection ?? 'center') === 'center' && dashboard.header.showDescription !== false && dashboard.metadata.description && !getCenterSection(dashboard.header).children?.some(c => c.id === 'header-description')"
                class="header-description-item"
                :style="getHeaderDescriptionGridStyle(dashboard.header)"
              >
                <p 
                  :style="getDescriptionStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.description }}
                </p>
              </div>
              <!-- Logo (if configured to show in center section and no logo in children) -->
              <div 
                v-if="(dashboard.header.logoSection ?? 'left') === 'center' && dashboard.header.showLogo !== false && dashboard.header.logo?.src && !getCenterSection(dashboard.header).children?.some(c => c.id === 'header-logo')"
                class="header-logo-item"
                :style="getHeaderLogoGridStyle(dashboard.header)"
              >
                <img 
                  :src="dashboard.header.logo.src"
                  :alt="dashboard.header.logo.alt || 'Logo'"
                  :style="getLogoStyle(dashboard.header)"
                />
              </div>
              <!-- Render children plugins -->
              <template v-if="getCenterSection(dashboard.header).children">
                <div
                  v-for="child in getCenterSection(dashboard.header).children"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <div
                    v-if="child.pluginId === 'navigation' || child.type === 'navigation'"
                    class="dashboard-navigation-layout"
                    :style="getNavigationStyle(child.config || dashboard.navigation)"
                  >
                    <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
                    <div v-if="(child.config?.type || dashboard.navigation?.type) === 'tabs' || (child.config?.type || dashboard.navigation?.type) === 'tab'" style="width: 100%;">
                      <n-tabs 
                        v-model:value="currentPageId"
                        :type="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.type || 'line'"
                        :size="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.size || 'medium'"
                        class="nav-tabs"
                        :style="getTabStyle()"
                      >
                        <n-tab-pane 
                          v-for="page in dashboard.pages" 
                          :key="page.id"
                          :name="page.id"
                          :tab="page.title"
                        />
                      </n-tabs>
                    </div>
                    
                    <!-- Render custom HTML content when navigation type is 'custom' -->
                    <div 
                      v-else-if="(child.config?.type || dashboard.navigation?.type) === 'custom'"
                      class="nav-custom"
                      :key="`custom-nav-${currentPageId}`"
                      v-html="getCustomNavigationContent(child.config || dashboard.navigation)"
                      @click="handleCustomNavClick"
                    ></div>
                    
                    <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
                    <template v-else>
                      <!-- Render page navigation buttons -->
                      <n-button 
                        v-for="page in dashboard.pages" 
                        :key="page.id"
                        @click="switchPage(page.id)"
                        :type="getButtonType(page.id)"
                        :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                        :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                        :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                        :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                        :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                        :style="getButtonStyle(page.id)"
                        class="nav-button"
                      >
                        <template v-if="page.icon">
                          <span class="nav-button-icon">{{ page.icon }}</span>
                        </template>
                        {{ page.title }}
                      </n-button>
                      
                      <!-- Render custom navigation buttons -->
                      <n-button 
                        v-for="btn in (child.config?.customButtons || dashboard.navigation?.customButtons)" 
                        :key="btn.id"
                        @click="handleCustomButton(btn)"
                        :disabled="btn.disabled"
                        :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                        :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                        :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                        :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                        :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                        :style="getCustomButtonStyle(btn)"
                        class="nav-button"
                      >
                        <template v-if="btn.icon">
                          <span class="nav-button-icon">{{ btn.icon }}</span>
                        </template>
                        {{ btn.label }}
                      </n-button>
                    </template>
                  </div>
                  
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
              <!-- Title (if configured to show in right section and no title in children) -->
              <div
                v-if="(dashboard.header.titleSection ?? 'center') === 'right' && dashboard.header.showTitle !== false && dashboard.metadata.title && !getRightSection(dashboard.header).children?.some(c => c.id === 'header-title')"
                class="header-title-item"
                :style="getHeaderTitleGridStyle(dashboard.header)"
              >
                <h2 
                  :style="getTitleStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.title }}
                </h2>
              </div>
              <!-- Description (if configured to show in right section and no description in children) -->
              <div
                v-if="(dashboard.header.descriptionSection ?? 'center') === 'right' && dashboard.header.showDescription !== false && dashboard.metadata.description && !getRightSection(dashboard.header).children?.some(c => c.id === 'header-description')"
                class="header-description-item"
                :style="getHeaderDescriptionGridStyle(dashboard.header)"
              >
                <p 
                  :style="getDescriptionStyle(dashboard.header)"
                >
                  {{ dashboard.metadata.description }}
                </p>
              </div>
              <!-- Logo (if configured to show in right section and no logo in children) -->
              <div 
                v-if="(dashboard.header.logoSection ?? 'left') === 'right' && dashboard.header.showLogo !== false && dashboard.header.logo?.src && !getRightSection(dashboard.header).children?.some(c => c.id === 'header-logo')"
                class="header-logo-item"
                :style="getHeaderLogoGridStyle(dashboard.header)"
              >
                <img 
                  :src="dashboard.header.logo.src"
                  :alt="dashboard.header.logo.alt || 'Logo'"
                  :style="getLogoStyle(dashboard.header)"
                />
              </div>
              <!-- Render children plugins -->
              <template v-if="getRightSection(dashboard.header).children">
                <div
                  v-for="child in getRightSection(dashboard.header).children"
                  :key="child.id"
                  class="header-section-child"
                  :style="getHeaderChildStyle(child)"
                >
                  <!-- Special handling for navigation in header sections -->
                  <div
                    v-if="child.pluginId === 'navigation' || child.type === 'navigation'"
                    class="dashboard-navigation-layout"
                    :style="getNavigationStyle(child.config || dashboard.navigation)"
                  >
                    <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
                    <div v-if="(child.config?.type || dashboard.navigation?.type) === 'tabs' || (child.config?.type || dashboard.navigation?.type) === 'tab'" style="width: 100%;">
                      <n-tabs 
                        v-model:value="currentPageId"
                        :type="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.type || 'line'"
                        :size="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.size || 'medium'"
                        class="nav-tabs"
                        :style="getTabStyle()"
                      >
                        <n-tab-pane 
                          v-for="page in dashboard.pages" 
                          :key="page.id"
                          :name="page.id"
                          :tab="page.title"
                        />
                      </n-tabs>
                    </div>
                    
                    <!-- Render custom HTML content when navigation type is 'custom' -->
                    <div 
                      v-else-if="(child.config?.type || dashboard.navigation?.type) === 'custom'"
                      class="nav-custom"
                      :key="`custom-nav-${currentPageId}`"
                      v-html="getCustomNavigationContent(child.config || dashboard.navigation)"
                      @click="handleCustomNavClick"
                    ></div>
                    
                    <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
                    <template v-else>
                      <!-- Render page navigation buttons -->
                      <n-button 
                        v-for="page in dashboard.pages" 
                        :key="page.id"
                        @click="switchPage(page.id)"
                        :type="getButtonType(page.id)"
                        :style="getButtonStyle(page.id)"
                        class="nav-button"
                      >
                        {{ page.title }}
                      </n-button>
                    </template>
                  </div>
                  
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
            <!-- Logo - independently positioned -->
            <div 
              v-if="dashboard.header.showLogo !== false && dashboard.header.logo?.src"
              class="header-logo-item"
              :style="getHeaderLogoGridStyle(dashboard.header)"
            >
              <img 
                :src="dashboard.header.logo.src"
                :alt="dashboard.header.logo.alt || 'Logo'"
                :style="getLogoStyle(dashboard.header)"
              />
            </div>
            
            <!-- Title - independently positioned -->
            <div
                v-if="dashboard.header.showTitle !== false && dashboard.metadata.title" 
              class="header-title-item"
              :style="getHeaderTitleGridStyle(dashboard.header)"
            >
              <h2 
                :style="getTitleStyle(dashboard.header)"
              >
                {{ dashboard.metadata.title }}
              </h2>
            </div>
            
            <!-- Description/Subtitle - independently positioned -->
            <div
                v-if="dashboard.header.showDescription !== false && dashboard.metadata.description"
              class="header-description-item"
              :style="getHeaderDescriptionGridStyle(dashboard.header)"
            >
              <p 
                :style="getDescriptionStyle(dashboard.header)"
              >
                {{ dashboard.metadata.description }}
              </p>
            </div>
            
            <!-- Header children (plugins/elements) -->
            <template v-if="dashboard.header.children && dashboard.header.children.length > 0">
              <div
                v-for="child in dashboard.header.children"
                :key="child.id"
                class="header-child"
                :style="getHeaderChildStyle(child)"
              >
              <!-- Special handling for navigation in header -->
              <div
                v-if="child.pluginId === 'navigation' || child.type === 'navigation'"
                class="dashboard-navigation-layout"
                :style="getNavigationStyle(child.config || dashboard.navigation)"
              >
                <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
                <div v-if="(child.config?.type || dashboard.navigation?.type) === 'tabs' || (child.config?.type || dashboard.navigation?.type) === 'tab'" style="width: 100%;">
                  <n-tabs 
                    v-model:value="currentPageId"
                    :type="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.type || 'line'"
                    :size="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.size || 'medium'"
                    class="nav-tabs"
                    :style="getTabStyle()"
                  >
                    <n-tab-pane 
                      v-for="page in dashboard.pages" 
                      :key="page.id"
                      :name="page.id"
                      :tab="page.title"
                    />
                  </n-tabs>
                </div>
                
                <!-- Render custom HTML content when navigation type is 'custom' -->
                <div 
                  v-else-if="(child.config?.type || dashboard.navigation?.type) === 'custom'"
                  class="nav-custom"
                  :key="`custom-nav-${currentPageId}`"
                  v-html="getCustomNavigationContent(child.config || dashboard.navigation)"
                  @click="handleCustomNavClick"
                ></div>
                
                <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
                <template v-else>
                  <!-- Render page navigation buttons -->
                  <n-button 
                    v-for="page in dashboard.pages" 
                    :key="page.id"
                    @click="switchPage(page.id)"
                    :type="getButtonType(page.id)"
                    :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                    :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                    :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                    :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                    :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                    :style="getButtonStyle(page.id, child.config)"
                    class="nav-button"
                  >
                    <template v-if="page.icon">
                      <span class="nav-button-icon">{{ page.icon }}</span>
                    </template>
                    {{ page.title }}
                  </n-button>
                  
                  <!-- Render custom navigation buttons -->
                  <n-button 
                    v-for="btn in (child.config?.customButtons || dashboard.navigation?.customButtons)" 
                    :key="btn.id"
                    @click="handleCustomButton(btn)"
                    :type="btn.type || 'default'"
                    :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                    :style="btn.style"
                    class="nav-button"
                  >
                    <template v-if="btn.icon">
                      <span class="nav-button-icon">{{ btn.icon }}</span>
                    </template>
                    {{ btn.label }}
                  </n-button>
                </template>
              </div>
              <!-- Regular plugin renderer for other plugins -->
              <plugin-renderer
                v-else-if="child.pluginId"
                :plugin-id="child.pluginId"
                :config="child.config"
                :data-binding="child.dataBinding"
                :theme="dashboard.theme"
                :allow-pointer-events="true"
                :key="`header-${child.id}`"
                @plugin-event="handlePluginEvent"
              />
            </div>
          </template>
          </template>
        </div>
        
        <!-- Global navigation - visible on all pages -->
        <div 
          v-if="dashboard?.navigation?.position && typeof dashboard.navigation.position === 'object'"
          class="dashboard-navigation-layout"
          :style="getNavigationStyle(dashboard.navigation)"
        >
          <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
          <div v-if="dashboard.navigation.type === 'tabs' || dashboard.navigation.type === 'tab'" style="width: 100%;">
            <n-tabs 
              v-model:value="currentPageId"
              :type="dashboard.navigation.tabStyle?.type || 'line'"
              :size="dashboard.navigation.tabStyle?.size || 'medium'"
              class="nav-tabs"
              :style="getTabStyle()"
            >
              <n-tab-pane 
                v-for="page in dashboard.pages" 
                :key="page.id"
                :name="page.id"
                :tab="page.title"
              />
            </n-tabs>
          </div>
          
          <!-- Render custom HTML content when navigation type is 'custom' -->
          <div 
            v-else-if="dashboard.navigation.type === 'custom'"
            class="nav-custom"
            :key="`custom-nav-${currentPageId}`"
            v-html="getCustomNavigationContent(dashboard.navigation)"
            @click="handleCustomNavClick"
          ></div>
          
          <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
          <template v-else>
            <!-- Render page navigation buttons -->
            <n-button 
              v-for="page in dashboard.pages" 
              :key="page.id"
              @click="switchPage(page.id)"
              :type="getButtonType(page.id)"
              :size="dashboard.navigation.buttonStyle?.size || 'small'"
              :round="dashboard.navigation.buttonStyle?.shape === 'round'"
              :circle="dashboard.navigation.buttonStyle?.shape === 'circle'"
              :dashed="dashboard.navigation.buttonStyle?.variant === 'dashed'"
              :text="dashboard.navigation.buttonStyle?.variant === 'text'"
              :style="getButtonStyle(page.id)"
              class="nav-button"
            >
              <template v-if="page.icon">
                <span class="nav-button-icon">{{ page.icon }}</span>
              </template>
              {{ page.title }}
            </n-button>
            
            <!-- Render custom navigation buttons -->
            <n-button 
              v-for="btn in dashboard.navigation.customButtons" 
              :key="btn.id"
              @click="handleCustomButton(btn)"
              :disabled="btn.disabled"
              :size="dashboard.navigation.buttonStyle?.size || 'small'"
              :round="dashboard.navigation.buttonStyle?.shape === 'round'"
              :circle="dashboard.navigation.buttonStyle?.shape === 'circle'"
              :dashed="dashboard.navigation.buttonStyle?.variant === 'dashed'"
              :text="dashboard.navigation.buttonStyle?.variant === 'text'"
              :style="getCustomButtonStyle(btn)"
              class="nav-button"
            >
              <template v-if="btn.icon">
                <span class="nav-button-icon">{{ btn.icon }}</span>
              </template>
              {{ btn.label }}
            </n-button>
          </template>
        </div>
        
        <!-- Render all pages with their own grid layouts -->
        <div
          v-for="page in dashboard.pages"
          :key="`page-${page.id}`"
          class="page-container"
          :class="{ 'page-visible': page.id === currentPageId, 'page-hidden': page.id !== currentPageId }"
          :style="getPageContainerStyle(page)"
        >
          <!-- Page plugins in their own layout (grid, flex, or freeform) -->
          <div 
            class="page-grid" 
            :style="getPageLayoutStyle(page)"
            :key="`page-grid-${page.id}-${dashboardUpdateKey}`"
          >
            <!-- Plugin items -->
            <div
              v-for="plugin in (page.plugins || [])"
              :key="`${page.id}-${plugin.id}-${dashboardUpdateKey}`"
              class="grid-item"
              :style="getPluginStyle(plugin)"
            >
              <plugin-renderer
                :plugin-id="plugin.pluginId"
                :config="{ ...plugin.config, id: plugin.id, dataSource: resolveDataSource(plugin.dataSource) }"
                :theme="dashboard?.theme"
                :allow-pointer-events="page.id === currentPageId"
                :key="`${plugin.pluginId}-${plugin.id}`"
                @plugin-event="handlePluginEvent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useDashboardStore } from '@/stores/dashboard';
import PluginRenderer from '@/components/PluginRenderer.vue';
import { eventBus } from '@/core/event-bus';
import { calculateGridBackgroundStyles } from '@/core/layout';
import type { DashboardConfig } from '@/types/dashboard';
import { NButton, NTabs, NTabPane } from 'naive-ui';
import { useDashboardPages } from '@/composables/useDashboardPages';
import { useDashboardBackground } from '@/composables/useDashboardBackground';
import { useDashboardNavigation } from '@/composables/useDashboardNavigation';
import { useDashboardHeader } from '@/composables/useDashboardHeader';

const dashboardStore = useDashboardStore();
const dashboard = computed<DashboardConfig | null>(() => dashboardStore.currentDashboard);
const validationWarnings = computed(() => dashboardStore.validationWarnings);
const dismissedWarnings = ref<number[]>([]);

// Filter out dismissed warnings
const visibleWarnings = computed(() => {
  return validationWarnings.value.filter((_, index) => !dismissedWarnings.value.includes(index));
});

function dismissWarnings() {
  // Dismiss all warnings by adding all indices
  dismissedWarnings.value = validationWarnings.value.map((_, index) => index);
}

// Use composable for dashboard container style and other utilities
const dashboardPagesComposable = useDashboardPages(dashboard);
const getDashboardContainerStyleFromComposable = dashboardPagesComposable.getDashboardContainerStyle;
const getPageGridStyle = dashboardPagesComposable.getPageGridStyle;
const getPageLayoutStyle = dashboardPagesComposable.getPageLayoutStyle;
const getPluginStyle = dashboardPagesComposable.getPluginStyle; // Use composable's getPluginStyle for flex layout support
const currentPage = dashboardPagesComposable.currentPage;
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
const getTitleStyle = headerComposable.getTitleStyle;
const getDescriptionStyle = headerComposable.getDescriptionStyle;
const getHeaderTitleGridStyle = headerComposable.getHeaderTitleGridStyle;
const getLogoStyle = headerComposable.getLogoStyle;
const getHeaderLogoGridStyle = headerComposable.getHeaderLogoGridStyle;
const getHeaderDescriptionGridStyle = headerComposable.getHeaderDescriptionGridStyle;
const getHeaderChildStyle = headerComposable.getHeaderChildStyle;
const getHeaderSectionStyle = headerComposable.getHeaderSectionStyle;
const usesSections = headerComposable.usesSections;
const shouldRenderLeftSection = headerComposable.shouldRenderLeftSection;
const shouldRenderCenterSection = headerComposable.shouldRenderCenterSection;
const shouldRenderRightSection = headerComposable.shouldRenderRightSection;
const getCenterSection = headerComposable.getCenterSection;
const getRightSection = headerComposable.getRightSection;

// Page container style is now provided by useDashboardPages composable
const getPageContainerStyle = dashboardPagesComposable.getPageContainerStyle;
const getPageShowGrid = dashboardPagesComposable.getPageShowGrid;
const getAllGridCells = dashboardPagesComposable.getAllGridCells;
const getCellPlaceholderStyle = dashboardPagesComposable.getCellPlaceholderStyle;

// Style-related functions are now provided by useDashboardStyles composable
// (generateMultiLayerBackground, generateInnerShadow, getUnifiedPositionStyle)

// Dashboard container style - uses composable with priority system:
// Dashboard JSON schema > Built-in theme > Default values
const getDashboardContainerStyle = () => {
  return getDashboardContainerStyleFromComposable();
};

// Dashboard outer grid style is now provided by useDashboardPages composable
const getDashboardGridStyle = dashboardPagesComposable.getDashboardGridStyle;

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
        position: 'top',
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
          plugins: [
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
  overflow-x: auto;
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
  overflow: auto;
  background-color: transparent; /* Make content area transparent to show background */
  position: relative;
  z-index: 5; /* Ensure content appears above background but below header/nav */
  pointer-events: none; /* Allow events to pass through to background */
  /* Grid properties are now set dynamically via :style binding */
}

/* Grid item styles */
.grid-item {
  position: relative; /* Default to relative for flex/grid layouts */
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0; /* Critical: allow grid items to shrink to fit grid cell, preventing content from expanding row */
  max-height: 100%; /* Prevent grid item from exceeding row height */
  overflow: hidden; /* Prevent content from expanding beyond grid cell */
  pointer-events: auto; /* Allow grid items to receive events */
  outline: none;
  background: transparent; /* Ensure no background shows through under panels */
  align-self: stretch; /* Ensure grid items stretch to fill grid cell height */
  /* For grid layout: items should fill grid cell without affecting row height */
  /* For flex layout: items use flex properties set inline */
}

.grid-item .plugin-renderer {
  flex: 1 1 0%; /* Use flex to fill available space in column direction */
  min-height: 0; /* Critical: allow plugin-renderer to shrink, preventing content from expanding grid item */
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
  height: 100%;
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
  min-height: 100%; /* Ensure grid fills container */
  height: auto; /* Allow grid to grow beyond viewport for many rows */
  overflow-y: auto; /* Enable vertical scrolling when content exceeds viewport */
  overflow-x: hidden; /* Prevent horizontal scrolling */
  pointer-events: none; /* Allow events to pass through to background */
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
