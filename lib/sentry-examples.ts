import * as Sentry from '@sentry/nextjs';

/**
 * Example: How to use Sentry in your API routes
 * 
 * Replace 'your-route' with your actual route path
 */

export async function GET(request: Request) {
  try {
    // Your API logic here
    
    // Add context for better debugging
    Sentry.setTag('api_route', 'example');
    Sentry.setUser({
      id: 'user-id', // Replace with actual user ID if available
      email: 'user@example.com', // Replace with actual email if available
    });

    return Response.json({ success: true, message: 'API working' });
  } catch (error) {
    // Capture and report the error to Sentry
    Sentry.captureException(error, {
      tags: {
        api_route: 'example',
      },
      level: 'error',
    });

    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Example: How to use Sentry in client components
 * 
 * Use this pattern in your React components:
 * 
 * 'use client';
 * import * as Sentry from '@sentry/nextjs';
 * 
 * export default function MyComponent() {
 *   const handleClick = () => {
 *     try {
 *       // Your logic
 *     } catch (error) {
 *       Sentry.captureException(error);
 *     }
 *   };
 * 
 *   return <button onClick={handleClick}>Click me</button>;
 * }
 */

/**
 * Example: How to capture messages
 * 
 * Sentry.captureMessage('User completed onboarding', 'info');
 * Sentry.captureMessage('Database connection failed', 'warning');
 * Sentry.captureMessage('Critical system error', 'fatal');
 */

/**
 * Example: How to use transactions for performance monitoring
 * 
 * const transaction = Sentry.startTransaction({
 *   op: 'database',
 *   name: 'fetch_user_data',
 * });
 * 
 * try {
 *   // Your database query
 * } finally {
 *   transaction.finish();
 * }
 */
