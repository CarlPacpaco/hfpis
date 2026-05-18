import { getSession, SystemOperator } from './session';
import { logActivity } from '../database';
import { logError } from '../logger';
import { z } from 'zod';

export function withAuth<TArgs>(
  allowedRoles: SystemOperator['role'][] | 'ALL',
  schema: z.ZodType<TArgs> | null,
  handler: (event: Electron.IpcMainInvokeEvent, args: TArgs, operator: SystemOperator) => Promise<any> | any
) {
  return async (event: Electron.IpcMainInvokeEvent, args: unknown) => {
    try {
      const operator = getSession();
      if (!operator) {
        return { success: false, error: 'Unauthorized: No active session' };
      }
      
      if (allowedRoles !== 'ALL' && !allowedRoles.includes(operator.role)) {
        return { success: false, error: `Forbidden: Requires one of [${allowedRoles.join(', ')}]` };
      }

      let parsedArgs = args;
      if (schema) {
        const validation = schema.safeParse(args);
        if (!validation.success) {
          const errorMsg = validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
          return { success: false, error: `Invalid Data: ${errorMsg}` };
        }
        parsedArgs = validation.data;
      }

      return await handler(event, parsedArgs as TArgs, operator);
    } catch (err: any) {
      logError(`IPC Exception: ${err.message}`);
      return { success: false, error: err.message || 'Internal Server Error' };
    }
  };
}
