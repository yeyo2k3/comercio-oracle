import { Injectable } from '@angular/core';
import { HttpClient,HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Comerciante {
  id: string;
  nombre: string;                  
  telefono: string;
  email: string;                   
  fecha_registro: string;             
  estado: estado;
  establecimientos: number;
}

export interface estado{
  id:number;
  nombre: string;  
}

export interface PagedResponse<T> {
  comerciantes: T[];
  totalElements: number;
  totalPages: number;
  number: number;      
  size: number;        
}

export interface ComercianteQuery {
  page?: number;            
  size?: number;            // e.g. 10, 20   
}

@Injectable({ providedIn: 'root' })
export class ComercianteService {
  private baseUrl = `${environment.apiUrl}/api/admin/comerciante`; 

  constructor(private http: HttpClient) { }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getMerchants(q: ComercianteQuery = {}): Observable<PagedResponse<Comerciante>> {
    let params = new HttpParams();
    if (q.page !== undefined) params = params.set('page', q.page.toString());
    if (q.size !== undefined) params = params.set('size', q.size.toString());      
    return this.http.get<PagedResponse<Comerciante>>(this.baseUrl,{headers:this.getAuthHeaders(),params});
  }

  activar(id: string, activar:number)   { 
    let params = new HttpParams();
    params.set('idEstado',activar)
    return this.http.patch(`${this.baseUrl}/${id}`, {id},{headers:this.getAuthHeaders(),params}); }  
  eliminar(id: string)  { return this.http.delete(`${this.baseUrl}/${id}`); }
}
