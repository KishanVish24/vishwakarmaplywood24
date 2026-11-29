import type { Handler, HandlerResponse } from '@netlify/functions';
import serverless from 'serverless-http';
import { createApp } from '../../server.ts';

const appPromise = createApp({ serveFrontend: false });

function isHandlerResponse(value: unknown): value is HandlerResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'statusCode' in value &&
    typeof value.statusCode === 'number'
  );
}

export const handler: Handler = async (event, context) => {
  const app = await appPromise;
  const response = await serverless(app)(event, context);
  if (!isHandlerResponse(response)) {
    throw new Error('Express adapter returned an invalid Netlify response.');
  }
  return response;
};
