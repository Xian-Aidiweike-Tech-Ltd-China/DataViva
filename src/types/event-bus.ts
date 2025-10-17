export type EventHandler = (...args: any[]) => void;

export interface EventBus {
  on(event: string, handler: EventHandler): void;
  off(event: string, handler: EventHandler): void;
  emit(event: string, ...args: any[]): void;
  once(event: string, handler: EventHandler): void;
}
