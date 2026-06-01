// Tipos de comprobante AFIP
export enum AfipCbteTipo {
  FACTURA_A = 1,
  NOTA_DEBITO_A = 2,
  NOTA_CREDITO_A = 3,
  FACTURA_B = 6,
  NOTA_DEBITO_B = 7,
  NOTA_CREDITO_B = 8,
  FACTURA_C = 11,
  NOTA_DEBITO_C = 12,
  NOTA_CREDITO_C = 13,
}

// Tipos de documento del receptor
export enum AfipDocTipo {
  CUIT = 80,
  CUIL = 86,
  DNI = 96,
  PASAPORTE = 94,
  CI_EXTRANJERA = 95,
}

// Códigos de IVA
export enum AfipAlicIvaId {
  IVA_0 = 3,
  IVA_105 = 4,
  IVA_21 = 5,
  IVA_27 = 6,
}

// Códigos de concepto
export enum AfipConceptoTipo {
  PRODUCTOS = 1,
  SERVICIOS = 2,
  PRODUCTOS_SERVICIOS = 3,
}

// Códigos de moneda
export enum AfipMoneda {
  PESOS = 'PES',
  DOLAR = 'DOL',
  EURO = 'EUR',
  REAL = 'BRL',
}

// Códigos de estado
export enum AfipEstado {
  APROBADO = 'A',
  RECHAZADO = 'R',
  OBSERVADO = 'O',
}

// Datos de un comprobante individual
export interface AfipCbteDatos {
  // Desde (número de comprobante desde)
 CbteDesde: number;
  // Hasta (número de comprobante hasta)
  CbteHasta: number;
  // Punto de venta
  PtoVta: number;
  // Tipo de comprobante
  CbteTipo: AfipCbteTipo;
  // Fecha del comprobante (YYYYMMDD)
  FchServ: string | null; // solo servicios
  FchVto: string | null; // solo servicios
  // Tipo de documento del receptor
  DocTipo: AfipDocTipo;
  // Número de documento del receptor
  NroDoc: string;
  // Importe bruto gravado
  ImpTotal: number;
  // Importe total con IVA
  ImpTotConc: number;
  // Importe neto gravado
  ImpNeto: number;
  // Importe exento
  ImpOpEx: number;
  // Importe IVA
  ImpIVA: number;
  // Importe tributos
  ImpTrib: number;
  // Moneda
  MonId: AfipMoneda;
  MonCotiz: number;
  // CAE
  CodAutorizacion: string;
  // Fecha vencimiento CAE
  FchVtoCAE: string;
  // Resultado
  Resultado: AfipEstado;
  // Observaciones AFIP
  Obs?: Array<{ Code: number; Msg: string }>;
  // PDF URL (interno, no de AFIP)
  PdfUrl?: string;
}

// Alicuota IVA
export interface AfipAlicIva {
  Id: AfipAlicIvaId;
  BaseImp: number;
  Importe: number;
}

// Tributo
export interface AfipTributo {
  Id: number;
  Desc: string;
  BaseImp: number;
  Alic: number;
  Importe: number;
}

// Request para FECAESolicitar
export interface FECAERequest {
  CantReg: number;
  PtoVta: number;
  CbteTipo: AfipCbteTipo;
  Concepto: AfipConceptoTipo;
  DocTipo: AfipDocTipo;
  NroDoc: string;
  CbteDesde: number;
  CbteHasta: number;
  FchServ: string | null;
  FchVto: string | null;
  FchEmis: string;
  ImpTotal: number;
  ImpTotConc: number;
  ImpNeto: number;
  ImpOpEx: number;
  ImpIVA: number;
  ImpTrib: number;
  MonId: AfipMoneda;
  MonCotiz: number;
  // Alicuotas IVA
  Iva: AfipAlicIva[];
  // Tributos
  Tributos?: AfipTributo[];
  // Datos opcionales adicionales
  CbtesAsoc?: Array<{
    Tipo: number;
    PtoVta: number;
    Nro: number;
  }>;
}

// Response de FECAESolicitar
export interface FECAEResponse {
  FeCabResp: {
    CantReg: number;
    PtoVta: number;
    CbteTipo: number;
    FchProceso: string;
    CuitEmisor: string;
  };
  FeDetResp: Array<{
    CAE: string;
    CAEFchVto: string;
    FchProceso: string;
    PtoVta: number;
    CbteDesde: number;
    CbteHasta: number;
    CbteTipo: number;
    DocTipo: number;
    NroDoc: string;
    Resultado: string;
    Reproceso: string;
    Obs?: Array<{ Code: number; Msg: string }>;
    Err?: Array<{ Code: number; Msg: string }>;
    Evento?: string;
  }>;
}

// Response de consulta (FECompConsultar)
export interface FECompConsultaResponse {
  ResultGet: {
    CbteDesde: number;
    CbteHasta: number;
    CbteTipo: number;
    FchEmis: string;
    PtoVta: number;
    CuitEmisor: string;
    CodAutorizacion: string;
    FchVto: string;
    ImpTotal: number;
    CodBarra: string;
    Detalle: Array<{
      CAE: string;
      CAEFchVto: string;
      Resultado: string;
      Obs?: Array<{ Code: number; Msg: string }>;
    }>;
  };
}

// Response WSAA (Ticket de Acceso)
export interface WSAAAuthResponse {
  Token: string;
  Sign: string;
  GenerationTime: string;
  ExpirationTime: string;
}

// Configuración AFIP (desde .env)
export interface AfipConfig {
  cuit: string;
  certPath: string;
  privateKeyPath: string;
  production: boolean;
  puntoVenta: number;
  // Calculados
  isConfigured: boolean;
  wsaaUrl: string;
  wsfeUrl: string;
}

