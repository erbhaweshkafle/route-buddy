/**
 * OpenAPI 3.1 spec for the Routing Buddy API.
 * Kept hand-written so we can document quotas, stub-mode behavior, and
 * rate-limit headers accurately — auto-generators miss those.
 *
 * Rule of thumb: if a DTO changes in @route-buddy/contracts, the schema
 * block below must be updated. CI should grep for the schema names to
 * catch drift (tracked as a follow-up for Step 8).
 */
export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Routing Buddy API',
    version: '0.1.0',
    description: [
      'Logistics SaaS API: authentication, parcel scanning, route optimization,',
      'subscriptions, ads, analytics, admin.',
      '',
      '## Versioning & deprecation',
      '',
      '- Base path is `/api/v1`. Additive changes ship here; breaking changes',
      '  require `/api/v2` running alongside `/api/v1`.',
      '- Deprecated endpoints emit `Deprecation: true`, `Sunset: <HTTP-date>`,',
      '  and `Link; rel="successor-version"` headers (RFC 8594 / IETF',
      '  Deprecation draft). Minimum dual-run window is 90 days.',
      '- Clients MUST ignore unknown response fields and enum values.',
      '- DTOs and error codes live in `@route-buddy/contracts` (currently',
      '  frozen at `0.1.0` for the mobile + admin build-out).',
      '- Full policy: `docs/api-versioning.md`.',
    ].join('\n'),
  },
  servers: [
    { url: 'http://localhost:8080/api/v1', description: 'Local dev (via Nginx)' },
    { url: 'http://localhost:4000/api/v1', description: 'Local dev (direct)' },
  ],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Parcels' },
    { name: 'Scans' },
    { name: 'Routes' },
    { name: 'Subscriptions' },
    { name: 'Ads' },
    { name: 'Analytics' },
    { name: 'Admin' },
    { name: 'Health' },
  ],
  components: {
    securitySchemes: {
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ErrorEnvelope: {
        type: 'object',
        required: ['success', 'error', 'message'],
        properties: {
          success: { type: 'boolean', enum: [false] },
          error: {
            type: 'string',
            enum: [
              'BAD_REQUEST',
              'VALIDATION_ERROR',
              'UNAUTHORIZED',
              'FORBIDDEN',
              'NOT_FOUND',
              'CONFLICT',
              'QUOTA_EXCEEDED',
              'RATE_LIMITED',
              'EXTERNAL_SERVICE_ERROR',
              'INTERNAL_ERROR',
            ],
          },
          message: { type: 'string' },
          details: {},
        },
      },
      TokenPair: {
        type: 'object',
        required: ['accessToken', 'refreshToken', 'expiresIn'],
        properties: {
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
          expiresIn: { type: 'integer', description: 'Access token TTL, seconds' },
        },
      },
      PublicUser: {
        type: 'object',
        required: ['id', 'role', 'subscriptionPlan', 'subscriptionStatus', 'parcelsUsedToday', 'createdAt'],
        properties: {
          id: { type: 'string', pattern: '^[a-f0-9]{24}$' },
          fullName: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: 'string' },
          role: { type: 'string', enum: ['driver', 'admin'] },
          subscriptionPlan: { type: 'string', enum: ['free', 'premium'] },
          subscriptionStatus: {
            type: 'string',
            enum: ['inactive', 'trialing', 'active', 'past_due', 'canceled', 'expired'],
          },
          trialEndDate: { type: 'string', format: 'date-time' },
          parcelsUsedToday: { type: 'integer', minimum: 0 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        required: ['user', 'tokens'],
        properties: {
          user: { $ref: '#/components/schemas/PublicUser' },
          tokens: { $ref: '#/components/schemas/TokenPair' },
        },
      },
      Parcel: {
        type: 'object',
        required: ['id', 'userId', 'address', 'barcodeType', 'deliveryStatus', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          trackingNumber: { type: 'string' },
          courierName: { type: 'string' },
          recipientName: { type: 'string' },
          recipientPhone: { type: 'string' },
          address: { type: 'string' },
          latitude: { type: 'number' },
          longitude: { type: 'number' },
          barcodeType: {
            type: 'string',
            enum: ['CODE_128', 'CODE_39', 'EAN_13', 'UPC_A', 'QR_CODE', 'DATA_MATRIX', 'PDF_417', 'UNKNOWN'],
          },
          deliveryStatus: {
            type: 'string',
            enum: ['pending', 'out_for_delivery', 'delivered', 'failed', 'returned'],
          },
          notes: { type: 'string' },
          scannedImageUrl: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Route: {
        type: 'object',
        required: ['id', 'userId', 'parcelIds', 'optimizedStops', 'createdAt'],
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          parcelIds: { type: 'array', items: { type: 'string' } },
          optimizedStops: {
            type: 'array',
            items: {
              type: 'object',
              required: ['parcelId', 'order', 'lng', 'lat'],
              properties: {
                parcelId: { type: 'string' },
                order: { type: 'integer' },
                lng: { type: 'number' },
                lat: { type: 'number' },
                address: { type: 'string' },
                legDistanceMeters: { type: 'number' },
                legDurationSec: { type: 'number' },
              },
            },
          },
          totalDistance: { type: 'number', description: 'meters' },
          estimatedDuration: { type: 'number', description: 'seconds' },
          routePolyline: { type: 'string', description: 'encoded polyline' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Liveness + dependency readiness',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/docs': {
      get: { tags: ['Health'], summary: 'Swagger UI', responses: { '200': { description: 'HTML' } } },
    },
    '/docs/openapi.json': {
      get: { tags: ['Health'], summary: 'OpenAPI spec JSON', responses: { '200': { description: 'OK' } } },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register with email+password',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 }, fullName: { type: 'string' }, phone: { type: 'string' } } } } } },
        responses: {
          '201': { description: 'Created', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          '409': { description: 'Email/phone already in use', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email+password',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } } },
        responses: { '200': { description: 'OK' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/send-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Send SMS OTP (Twilio in prod, stub+devCode in dev)',
        description: 'In stub mode (no TWILIO_* env vars), the 6-digit code is logged and returned as `devCode` in the response. In production, Twilio Verify delivers via SMS and no code is returned.',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['phone'], properties: { phone: { type: 'string', pattern: '^\\+[1-9]\\d{6,14}$' } } } } } },
        responses: { '200': { description: 'OK' }, '429': { description: 'Resend cooldown / too many attempts' } },
      },
    },
    '/auth/verify-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Verify OTP (auto-provisions account)',
        responses: { '200': { description: 'OK' }, '400': { description: 'Incorrect code' } },
      },
    },
    '/auth/google': {
      post: {
        tags: ['Auth'],
        summary: 'Login/register with a Google ID token',
        description: 'Pass a Google-issued ID token. Dev stub accepts `stub:<email>` when GOOGLE_OAUTH_CLIENT_ID is unset.',
        responses: { '200': { description: 'OK' }, '401': { description: 'Invalid token' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token + issue new access token',
        description: 'Refresh tokens are family-rotated. Replaying an old refresh token revokes the entire family (logs out everywhere).',
        responses: { '200': { description: 'OK' }, '401': { description: 'Invalid / replayed / revoked' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke the current session family',
        security: [{ bearer: [] }],
        responses: { '200': { description: 'OK' } },
      },
    },
    '/users/profile': {
      get: {
        tags: ['Users'],
        security: [{ bearer: [] }],
        responses: { '200': { description: 'OK' } },
      },
      put: {
        tags: ['Users'],
        security: [{ bearer: [] }],
        responses: { '200': { description: 'OK' }, '409': { description: 'Conflict' } },
      },
    },
    '/parcels': {
      post: {
        tags: ['Parcels'],
        security: [{ bearer: [] }],
        summary: 'Create parcel (free plan: 13/day quota enforced)',
        responses: { '201': { description: 'Created' }, '402': { description: 'Quota exceeded (free plan)' } },
      },
      get: { tags: ['Parcels'], security: [{ bearer: [] }], responses: { '200': { description: 'OK' } } },
    },
    '/parcels/{id}': {
      get: { tags: ['Parcels'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } } },
      put: { tags: ['Parcels'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
      delete: { tags: ['Parcels'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/routes/generate': {
      post: {
        tags: ['Routes'],
        security: [{ bearer: [] }],
        summary: 'Optimize stop order via OSRM; cached in Redis (1h) by input signature',
        responses: { '201': { description: 'Created' }, '502': { description: 'OSRM unavailable' } },
      },
    },
    '/routes/{id}': {
      get: { tags: ['Routes'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/scans': {
      post: { tags: ['Scans'], security: [{ bearer: [] }], responses: { '201': { description: 'Created' } } },
      get: { tags: ['Scans'], security: [{ bearer: [] }], responses: { '200': { description: 'OK' } } },
    },
    '/subscriptions/plans': {
      get: { tags: ['Subscriptions'], summary: 'Public plan catalog', responses: { '200': { description: 'OK' } } },
    },
    '/subscriptions/upgrade': {
      post: { tags: ['Subscriptions'], security: [{ bearer: [] }], summary: 'Upgrade to premium via Stripe (stubbed without STRIPE_SECRET_KEY)', responses: { '200': { description: 'OK' }, '409': { description: 'Already premium' } } },
    },
    '/subscriptions/trial': {
      post: { tags: ['Subscriptions'], security: [{ bearer: [] }], summary: 'Start 7-day free trial', responses: { '200': { description: 'OK' }, '409': { description: 'Already used / already premium' } } },
    },
    '/subscriptions/webhook': {
      post: { tags: ['Subscriptions'], summary: 'Stripe webhook (signature verified; raw body required)', responses: { '200': { description: 'OK' } } },
    },
    '/ads': {
      get: { tags: ['Ads'], security: [{ bearer: [] }], summary: 'List active ads for current user (returns [] for premium users)', responses: { '200': { description: 'OK' } } },
    },
    '/ads/{id}/impression': {
      post: { tags: ['Ads'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/ads/{id}/click': {
      post: { tags: ['Ads'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/analytics/event': {
      post: { tags: ['Analytics'], security: [{ bearer: [] }], responses: { '202': { description: 'Accepted' } } },
    },
    '/admin/users': {
      get: { tags: ['Admin'], security: [{ bearer: [] }], summary: 'admin only', responses: { '200': { description: 'OK' } } },
    },
    '/admin/users/{id}/disable': {
      post: { tags: ['Admin'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/admin/users/{id}/enable': {
      post: { tags: ['Admin'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/admin/ads': {
      get: { tags: ['Admin'], security: [{ bearer: [] }], responses: { '200': { description: 'OK' } } },
      post: { tags: ['Admin'], security: [{ bearer: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/admin/ads/{id}': {
      put: { tags: ['Admin'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
      delete: { tags: ['Admin'], security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
    },
    '/admin/logs': {
      get: { tags: ['Admin'], security: [{ bearer: [] }], responses: { '200': { description: 'OK' } } },
    },
    '/admin/analytics': {
      get: { tags: ['Admin'], security: [{ bearer: [] }], responses: { '200': { description: 'OK' } } },
    },
  },
} as const;
