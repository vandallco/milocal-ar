type ServerActionFn<T> = (...args: any[]) => Promise<T>;

interface ActionOptions {
  actionName: string;
}

export function withErrorHandling<T>(
  fn: ServerActionFn<T>,
  options: ActionOptions
): ServerActionFn<T> {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error: any) {
      // Log para debugging (servidor)
      console.error(`[${options.actionName}] Error capturado en wrapper:`, error);
      
      // Si ya es un error con mensaje amigable controlado, lo lanzamos tal cual
      if (error?.name === 'ValidationError') {
        throw error;
      }
      
      const message = error?.message || '';
      
      if (message === 'STALE_VERSION') {
        throw new Error('Lo sentimos, otro usuario modificó este producto. El stock ha cambiado, por favor reintenta.');
      }
      
      // Errores conocidos de Prisma
      if (error?.code === 'P2002') {
        throw new Error('Operación fallida: Ya existe un registro con estos datos únicos.');
      }
      if (error?.code === 'P2025') {
        throw new Error('Operación fallida: El registro no fue encontrado o ya fue eliminado.');
      }
      
      // Si el error tiene un mensaje explícito controlado (como los que tiramos en lógica de negocio), lo dejamos pasar
      // Ej: "Sin stock suficiente para...", "Operación bloqueada..."
      if (message && !error.code && !message.includes('Prisma') && !message.includes('database')) {
        throw error;
      }
      
      // Error genérico de seguridad para producción
      throw new Error('Ocurrió un error inesperado al procesar la solicitud. Intentá de nuevo.');
    }
  };
}

