import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '@core/api/api.service';
import { ApiResponse, CreateReservationModel, ReservationListQuery, ResponseReservationModel, updateReservationInterface } from '../models/reservations.model';

/** Date range of one GET /reservations call; a missing end is open, `{}` is everything. */
export interface DateRange {
    from?: string;
    to?: string;
}

/** HTTP calls of the reservations part of the contract (reservation-api `openapi.yaml`). */
@Injectable({ providedIn: 'root' })
export class ReservationsApiService {
    private readonly _api = inject(ApiService);

    getReservations(range: DateRange = {}): Observable<ResponseReservationModel> {
        const query = new URLSearchParams(Object.entries(range).filter(([, value]) => !!value)).toString();
        return this._api.get(query ? `reservations?${query}` : 'reservations');
    }

    /** One page of the list; filters, search and sorting are done by the API. */
    getPage(query: ReservationListQuery, offset: number, limit: number): Observable<ResponseReservationModel> {
        const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
        for (const [key, value] of Object.entries(query)) {
            if (Array.isArray(value)) {
                if (value.length) params.set(key, value.join(','));
            } else if (value === true) {
                params.set(key, '1');
            } else if (value) {
                params.set(key, String(value));
            }
        }
        return this._api.get(`reservations?${params}`);
    }

    add(reservation: CreateReservationModel): Observable<ApiResponse> {
        return this._api.post('reservations', reservation);
    }

    update(id: string, payload: updateReservationInterface): Observable<ApiResponse> {
        return this._api.patch(`reservations/${id}`, payload);
    }

    remove(id: string): Observable<ApiResponse> {
        return this._api.delete(`reservations/${id}`);
    }
}
