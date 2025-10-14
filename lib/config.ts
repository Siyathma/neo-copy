/**
 * Application Configuration
 * Environment-aware settings for optimal performance
 */

export const CONFIG = {
  // Environment detection
  isProduction: process.env.NODE_ENV === 'production',
  isAWS: typeof window !== 'undefined' && 
    (window.location.hostname.includes('amplifyapp.com') || 
     window.location.hostname.includes('neo.magicbit.cc')),

  // Timeout configurations (in milliseconds)
  // ULTRA-AGGRESSIVE TIMEOUTS FOR SLOW AWS SUPABASE CONNECTIONS
  timeouts: {
    // Session checks - increased significantly for AWS
    sessionCheck: process.env.NODE_ENV === 'production' ? 60000 : 5000, // 60s prod, 5s dev
    
    // User data loading - increased significantly for AWS
    userDataLoad: process.env.NODE_ENV === 'production' ? 60000 : 5000, // 60s prod, 5s dev
    
    // Direct queries - increased for AWS
    directQuery: process.env.NODE_ENV === 'production' ? 45000 : 3000, // 45s prod, 3s dev
    
    // Database queries - increased significantly for AWS
    dbQuery: process.env.NODE_ENV === 'production' ? 60000 : 10000, // 60s prod, 10s dev
    
    // Auth guard - increased significantly for AWS
    authGuard: process.env.NODE_ENV === 'production' ? 90000 : 30000, // 90s prod, 30s dev
    
    // Overall operation timeout - increased significantly for AWS
    overall: process.env.NODE_ENV === 'production' ? 90000 : 20000, // 90s prod, 20s dev
  },

  // Retry configurations
  retry: {
    maxAttempts: process.env.NODE_ENV === 'production' ? 2 : 1, // More retries in prod
    backoffMs: 1000, // Wait 1s between retries
  },

  // Cache configurations
  cache: {
    enabled: true,
    userDataTTL: 5 * 60 * 1000, // 5 minutes
    profileTTL: 10 * 60 * 1000, // 10 minutes
  },

  // Debug logging
  debug: {
    enabled: process.env.NODE_ENV !== 'production',
    verbose: false,
  },
};

// Helper function to log with environment context
export function logWithContext(level: 'log' | 'warn' | 'error', message: string, data?: any) {
  const prefix = `[${CONFIG.isProduction ? 'PROD' : 'DEV'}${CONFIG.isAWS ? '-AWS' : ''}]`;
  
  if (level === 'error') {
    console.error(`${prefix} ${message}`, data || '');
  } else if (level === 'warn') {
    console.warn(`${prefix} ${message}`, data || '');
  } else if (CONFIG.debug.enabled || CONFIG.debug.verbose) {
    console.log(`${prefix} ${message}`, data || '');
  }
}

// Helper to create timeout promise
export function createTimeout(ms: number, errorMessage: string): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(errorMessage)), ms)
  );
}

// Helper to retry with backoff
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxAttempts = CONFIG.retry.maxAttempts
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      logWithContext('log', `${operationName} attempt ${attempt}/${maxAttempts}`);
      return await operation();
    } catch (error) {
      lastError = error;
      logWithContext('warn', `${operationName} attempt ${attempt} failed`, error);
      
      if (attempt < maxAttempts) {
        const backoff = CONFIG.retry.backoffMs * attempt;
        logWithContext('log', `Retrying ${operationName} in ${backoff}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
      }
    }
  }
  
  logWithContext('error', `${operationName} failed after ${maxAttempts} attempts`, lastError);
  throw lastError;
}

