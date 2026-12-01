import { ApiClient, segment } from './api-client';

export const DELIVERIES_ENDPOINT = '/api/v1/deliveries';

// delivery-service: any signed-in user for their own deliveries; ROLE_ADMIN and ROLE_WAREHOUSE see all.
// Without a token the client sends anonymous requests (public tracking, 401 tests).
export class DeliveriesClient extends ApiClient {
  ofOrder(orderId: number | string) {
    return this.get(`/api/v1/orders/${segment(orderId)}/delivery`);
  }

  byId(id: number | string) {
    return this.get(`${DELIVERIES_ENDPOINT}/${segment(id)}`);
  }

  // `status` and the script entries are strings, so tests can send invalid values too.
  list(params: { status?: string; username?: string; page?: number | string; size?: number | string } = {}) {
    return this.get(DELIVERIES_ENDPOINT, params);
  }

  track(trackingCode: string) {
    return this.get(`${DELIVERIES_ENDPOINT}/track/${segment(trackingCode)}`);
  }

  advance(id: number) {
    return this.post(`${DELIVERIES_ENDPOINT}/${segment(id)}/courier/advance`);
  }

  script(id: number, attempts: string[] | undefined) {
    return this.put(`${DELIVERIES_ENDPOINT}/${segment(id)}/courier/script`, attempts === undefined ? {} : { attempts });
  }

  pause(id: number, paused: boolean) {
    return this.put(`${DELIVERIES_ENDPOINT}/${segment(id)}/courier/paused`, { paused });
  }

  courierSettings() {
    return this.get('/api/v1/admin/deliveries/courier');
  }
}
