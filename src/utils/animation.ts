import type { NavigationAnimation } from '@/types/dashboard';

type AnimationType = 'hover' | 'active' | 'focus' | 'stateChange';

export interface TransitionStyles {
  transition?: string;
  '--transition-duration'?: string;
  '--transition-timing'?: string;
  '--transition-delay'?: string;
  [key: string]: string | undefined;
}

export const getTransitionStyles = (
  animation: NavigationAnimation | undefined, 
  type: AnimationType = 'stateChange'
): TransitionStyles => {
  const anim = animation?.[type];
  if (!anim) return {};
  
  const properties = Array.isArray(anim.property) 
    ? anim.property.join(', ')
    : anim.property || 'all';
  const duration = anim.duration ?? 300;
  const easing = anim.easing || 'ease-in-out';
  const delay = anim.delay ?? 0;
  
  return {
    transition: `${properties} ${duration}ms ${easing} ${delay}ms`,
    '--transition-duration': `${duration}ms`,
    '--transition-timing': easing,
    '--transition-delay': `${delay}ms`
  };
};

export const getTabAnimationStyles = (animation: NavigationAnimation | undefined) => {
  const baseTransition = getTransitionStyles(animation, 'stateChange');
  const hoverTransition = getTransitionStyles(animation, 'hover');
  const activeTransition = getTransitionStyles(animation, 'active');
  
  return {
    '--tab-transition': baseTransition.transition || 'all 0.3s ease',
    '--tab-hover-transition': hoverTransition.transition || baseTransition.transition || 'all 0.2s ease',
    '--tab-active-transition': activeTransition.transition || baseTransition.transition || 'all 0.2s ease',
  };
};
