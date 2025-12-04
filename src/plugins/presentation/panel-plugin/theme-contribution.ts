/**
 * Panel Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the Panel plugin.
 * This function is called with the current theme ID and returns appropriate styles.
 * Dashboard authors can override these in their dashboard JSON if needed.
 * 
 * Advantages:
 * - Type-safe (TypeScript)
 * - Can provide different styles for different themes
 * - Works in both dev and production builds
 * - Simple and straightforward
 */

import type { ThemeConfig } from '@/types/dashboard';

export default function getPanelThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        panel: {
          headerStyle: {
            padding: '16px 20px 12px 24px',
            paddingBottom: '12px',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(139, 92, 246, 0.12) 40%, rgba(99, 102, 241, 0.08) 70%, transparent 100%)',
            borderBottom: '2px solid',
            borderImage: 'linear-gradient(90deg, rgba(59, 130, 246, 0.5) 0%, rgba(139, 92, 246, 0.3) 50%, transparent 100%) 1',
            fontWeight: '700',
            fontSize: '16px',
            color: '#ffffff',
            textAlign: 'left',
            borderRadius: '0',
            letterSpacing: '0.8px',
            textShadow: '0 3px 12px rgba(0, 0, 0, 0.5), 0 0 24px rgba(59, 130, 246, 0.3), 0 0 40px rgba(139, 92, 246, 0.2)',
            position: 'relative',
            overflow: 'hidden'
          },
          cardStyle: {
            borderRadius: '20px',
            outline: 'none',
            backdropFilter: 'blur(20px) saturate(200%)',
            background: 'linear-gradient(145deg, rgba(26, 32, 44, 0.65) 0%, rgba(30, 41, 59, 0.6) 30%, rgba(28, 36, 50, 0.65) 70%, rgba(24, 30, 40, 0.65) 100%)',
            padding: '0',
            margin: '0',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            position: 'relative',
            transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: 'translateZ(0)',
            willChange: 'transform, box-shadow'
          },
          contentStyle: {
            padding: '24px 28px',
            background: 'linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.03) 50%, transparent 100%)',
            borderRadius: '0',
            overflow: 'auto',
            flex: '1',
            color: 'rgba(255, 255, 255, 0.98)',
            position: 'relative'
          }
        }
      }
    };
  }
  
  // Default styles for other themes
  return {
    commonStyles: {
      panel: {
        cardStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          padding: '0',
          overflow: 'hidden'
        },
        headerStyle: {
          padding: '16px 20px',
          backgroundColor: 'rgba(0, 0, 0, 0.02)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
          fontSize: '16px',
          fontWeight: '600',
          color: '#333'
        },
        contentStyle: {
          padding: '20px',
          backgroundColor: 'transparent',
          color: '#666'
        }
      }
    }
  };
}

