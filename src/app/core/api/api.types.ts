import { components, paths } from './api.schema';

/** Schemas of the API contract (generated from reservation-api/openapi.yaml with `npm run api:types`). */
export type Schemas = components['schemas'];

/** JSON body of a response: `ApiBody<'/users', 'get', 200>`. */
export type ApiBody<P extends keyof paths, M extends keyof paths[P], S extends number> = paths[P][M] extends {
    responses: infer R;
}
    ? S extends keyof R
        ? R[S] extends { content: { 'application/json': infer B } }
            ? B
            : never
        : never
    : never;

/** JSON body of a request: `ApiRequest<'/login', 'post'>`. */
export type ApiRequest<P extends keyof paths, M extends keyof paths[P]> = paths[P][M] extends {
    requestBody: { content: { 'application/json': infer B } };
}
    ? B
    : paths[P][M] extends { requestBody?: { content: { 'application/json': infer B } } }
      ? B
      : never;
