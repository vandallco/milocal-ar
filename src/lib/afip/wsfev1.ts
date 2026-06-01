import { AfipConfig, FECAERequest, FECAEResponse, WSAAAuthResponse, FECompConsultaResponse } from './types';
import { logger } from '@/lib/logger';


/**
 * Construye el XML SOAP para la solicitud FECAESolicitar.
 */
function buildFECAEXml(auth: WSAAAuthResponse, request: FECAERequest, cuit: string): string {
  const alicuotasXml = request.Iva.map(a => `
            <AlicIva>
              <Id>${a.Id}</Id>
              <BaseImp>${a.BaseImp.toFixed(2)}</BaseImp>
              <Importe>${a.Importe.toFixed(2)}</Importe>
            </AlicIva>`).join('');

  const tributosXml = request.Tributos?.map(t => `
            <Tributo>
              <Id>${t.Id}</Id>
              <Desc>${t.Desc}</Desc>
              <BaseImp>${t.BaseImp.toFixed(2)}</BaseImp>
              <Alic>${t.Alic.toFixed(2)}</Alic>
              <Importe>${t.Importe.toFixed(2)}</Importe>
            </Tributo>`).join('') || '';

  const cbtesAsocXml = request.CbtesAsoc?.map(c => `
            <CbteAsoc>
              <Tipo>${c.Tipo}</Tipo>
              <PtoVta>${c.PtoVta}</PtoVta>
              <Nro>${c.Nro}</Nro>
            </CbteAsoc>`).join('') || '';

  const fchServ = request.FchServ ? `<FchServ>${request.FchServ}</FchServ>` : '';
  const fchVto = request.FchVto ? `<FchVto>${request.FchVto}</FchVto>` : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ar="http://ar.gov.afip.dif.facturaelectronica/">
  <soapenv:Header/>
  <soapenv:Body>
    <ar:FECAESolicitar>
      <ar:Auth>
        <ar:Token>${auth.Token}</ar:Token>
        <ar:Sign>${auth.Sign}</ar:Sign>
        <ar:Cuit>${cuit}</ar:Cuit>
      </ar:Auth>
      <ar:FeCAEReq>
        <ar:FeCabReq>
          <ar:CantReg>${request.CantReg}</ar:CantReg>
          <ar:PtoVta>${request.PtoVta}</ar:PtoVta>
          <ar:CbteTipo>${request.CbteTipo}</ar:CbteTipo>
        </ar:FeCabReq>
        <ar:FeDetReq>
          <ar:FECAEDetRequest>
            <ar:Concepto>${request.Concepto}</ar:Concepto>
            <ar:DocTipo>${request.DocTipo}</ar:DocTipo>
            <ar:NroDoc>${request.NroDoc}</ar:NroDoc>
            <ar:CbteDesde>${request.CbteDesde}</ar:CbteDesde>
            <ar:CbteHasta>${request.CbteHasta}</ar:CbteHasta>
            <ar:CbteFch>${request.FchEmis}</ar:CbteFch>
            ${fchServ}
            ${fchVto}
            <ar:ImpTotal>${request.ImpTotal.toFixed(2)}</ar:ImpTotal>
            <ar:ImpTotConc>${request.ImpTotConc.toFixed(2)}</ar:ImpTotConc>
            <ar:ImpNeto>${request.ImpNeto.toFixed(2)}</ar:ImpNeto>
            <ar:ImpOpEx>${request.ImpOpEx.toFixed(2)}</ar:ImpOpEx>
            <ar:ImpIVA>${request.ImpIVA.toFixed(2)}</ar:ImpIVA>
            <ar:ImpTrib>${request.ImpTrib.toFixed(2)}</ar:ImpTrib>
            <ar:MonId>${request.MonId}</ar:MonId>
            <ar:MonCotiz>${request.MonCotiz.toFixed(6)}</ar:MonCotiz>
            ${cbtesAsocXml ? `<ar:CbtesAsoc>${cbtesAsocXml}</ar:CbtesAsoc>` : ''}
            <ar:Iva>${alicuotasXml}
            </ar:Iva>
            ${tributosXml ? `<ar:Tributos>${tributosXml}</ar:Tributos>` : ''}
          </ar:FECAEDetRequest>
        </ar:FeDetReq>
      </ar:FeCAEReq>
    </ar:FECAESolicitar>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Parsea la respuesta SOAP compleja de AFIP para FECAESolicitar.
 */
function parseFECAEResponse(xml: string): FECAEResponse {
  const getFeCabResp = (tag: string) => {
    const match = new RegExp(`<${tag}>([^<]*)</${tag}>`, 'i').exec(xml);
    return match?.[1]?.trim() || '';
  };

  const detResponses: FECAEResponse['FeDetResp'] = [];
  const detBlocks = xml.split(/<ar:FECAEDetResponse>|<FECAEDetResponse>/i);
  
  for (let i = 1; i < detBlocks.length; i++) {
    const block = detBlocks[i];
    const endIdx = block.indexOf('</ar:FECAEDetResponse>') !== -1 
      ? block.indexOf('</ar:FECAEDetResponse>') 
      : block.indexOf('</FECAEDetResponse>');
    if (endIdx === -1) continue;
    const content = block.substring(0, endIdx);

    const obs: Array<{ Code: number; Msg: string }> = [];
    const obsMatches = content.match(/<Obs[^>]*>[\s\S]*?<\/Obs>/gi) || [];
    obsMatches.forEach(obsBlock => {
      const code = /<Code>(\d+)<\/Code>/i.exec(obsBlock)?.[1];
      const msg = /<Msg>([^<]+)<\/Msg>/i.exec(obsBlock)?.[1];
      if (code && msg) obs.push({ Code: parseInt(code), Msg: msg });
    });

    const errMatches = content.match(/<Err[^>]*>[\s\S]*?<\/Err>/gi) || [];
    const errs: Array<{ Code: number; Msg: string }> = [];
    errMatches.forEach(errBlock => {
      const code = /<Code>(\d+)<\/Code>/i.exec(errBlock)?.[1];
      const msg = /<Msg>([^<]+)<\/Msg>/i.exec(errBlock)?.[1];
      if (code && msg) errs.push({ Code: parseInt(code), Msg: msg });
    });

    detResponses.push({
      CAE: getTagValue(content, 'CAE'),
      CAEFchVto: getTagValue(content, 'CAEFchVto'),
      FchProceso: getTagValue(content, 'FchProceso'),
      PtoVta: parseInt(getTagValue(content, 'PtoVta') || '0'),
      CbteDesde: parseInt(getTagValue(content, 'CbteDesde') || '0'),
      CbteHasta: parseInt(getTagValue(content, 'CbteHasta') || '0'),
      CbteTipo: parseInt(getTagValue(content, 'CbteTipo') || '0'),
      DocTipo: parseInt(getTagValue(content, 'DocTipo') || '0'),
      NroDoc: getTagValue(content, 'NroDoc'),
      Resultado: getTagValue(content, 'Resultado') || 'R',
      Reproceso: getTagValue(content, 'Reproceso') || 'N',
      Obs: obs.length > 0 ? obs : undefined,
      Err: errs.length > 0 ? errs : undefined,
    });
  }

  return {
    FeCabResp: {
      CantReg: parseInt(getFeCabResp('CantReg') || '0'),
      PtoVta: parseInt(getFeCabResp('PtoVta') || '0'),
      CbteTipo: parseInt(getFeCabResp('CbteTipo') || '0'),
      FchProceso: getFeCabResp('FchProceso'),
      CuitEmisor: getFeCabResp('CuitEmisor'),
    },
    FeDetResp: detResponses,
  };
}

/**
 * Helper para extraer valor de tag XML tolerando namespaces (con y sin prefijo).
 */
function getTagValue(xml: string, tag: string): string {
  const patterns = [
    new RegExp(`<${tag}>([^<]*)</${tag}>`, 'i'),
    new RegExp(`<ar:${tag}>([^<]*)</ar:${tag}>`, 'i'),
    new RegExp(`<ns[\\d]+:${tag}>([^<]*)</ns[\\d]+:${tag}>`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(xml);
    if (match?.[1] !== undefined) return match[1].trim();
  }
  return '';
}

/**
 * Solicita el CAE a AFIP mediante el WSFEv1.
 */
export async function wsfeSolicitarCAE(
  auth: WSAAAuthResponse,
  request: FECAERequest,
  config: AfipConfig
): Promise<{
  success: boolean;
  response: FECAEResponse | null;
  error?: string;
}> {
  try {
    const soapXml = buildFECAEXml(auth, request, config.cuit);

    const response = await fetch(config.wsfeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': '"http://ar.gov.afip.dif.facturaelectronica/FECAESolicitar"',
      },
      body: soapXml,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`WSFE HTTP ${response.status}: ${errorText}`);
    }

    const responseXml = await response.text();
    const parsed = parseFECAEResponse(responseXml);

    if (parsed.FeDetResp.length === 0) {
      const errMatch = /<Errors>[\s\S]*?<\/Errors>/i.exec(responseXml);
      const errMsg = errMatch ? extractErrorMsgs(errMatch[0]) : 'Error desconocido de AFIP';
      throw new Error(errMsg);
    }

    for (const det of parsed.FeDetResp) {
      if (det.Resultado === 'R') {
        const errMessages = det.Err?.map(e => e.Msg).join('; ') || 'Comprobante rechazado por normativa fiscal.';
        throw new Error(`AFIP Rechazo: ${errMessages}`);
      }
    }

    return { success: true, response: parsed };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    logger.error("[AFIP WSFE] Error:", message);
    return {
      success: false,
      response: null,
      error: `FECAESolicitar falló: ${message}`,
    };
  }
}

/**
 * Consulta un comprobante emitido previamente.
 */
export async function wsfeConsultarComprobante(
  auth: WSAAAuthResponse,
  cbteTipo: number,
  ptoVta: number,
  cbteNro: number,
  config: AfipConfig
): Promise<{
  success: boolean;
  response: FECompConsultaResponse | null;
  error?: string;
}> {
  try {
    const soapXml = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ar="http://ar.gov.afip.dif.facturaelectronica/">
  <soapenv:Header/>
  <soapenv:Body>
    <ar:FECompConsultar>
      <ar:Auth>
        <ar:Token>${auth.Token}</ar:Token>
        <ar:Sign>${auth.Sign}</ar:Sign>
        <ar:Cuit>${config.cuit}</ar:Cuit>
      </ar:Auth>
      <ar:FeCompConsReq>
        <ar:CbteTipo>${cbteTipo}</ar:CbteTipo>
        <ar:CbteNro>${cbteNro}</ar:CbteNro>
        <ar:PtoVta>${ptoVta}</ar:PtoVta>
      </ar:FeCompConsReq>
    </ar:FECompConsultar>
  </soapenv:Body>
</soapenv:Envelope>`;

    const response = await fetch(config.wsfeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': '"http://ar.gov.afip.dif.facturaelectronica/FECompConsultar"',
      },
      body: soapXml,
    });

    if (!response.ok) {
      throw new Error(`WSFE HTTP ${response.status}`);
    }

    const responseXml = await response.text();
    const resultGet = responseXml.match(/<ResultGet>[\s\S]*?<\/ResultGet>/i);
    if (!resultGet) throw new Error('No se encontró información del comprobante.');

    const content = resultGet[0];
    
    return {
      success: true,
      response: {
        ResultGet: {
          CbteDesde: parseInt(getTagValue(content, 'CbteDesde') || '0'),
          CbteHasta: parseInt(getTagValue(content, 'CbteHasta') || '0'),
          CbteTipo: parseInt(getTagValue(content, 'CbteTipo') || '0'),
          FchEmis: getTagValue(content, 'FchEmis'),
          PtoVta: parseInt(getTagValue(content, 'PtoVta') || '0'),
          CuitEmisor: getTagValue(content, 'CuitEmisor'),
          CodAutorizacion: getTagValue(content, 'CodAutorizacion'),
          FchVto: getTagValue(content, 'FchVto'),
          ImpTotal: parseFloat(getTagValue(content, 'ImpTotal') || '0'),
          CodBarra: getTagValue(content, 'CodBarra'),
          Detalle: [{
            CAE: getTagValue(content, 'CodAutorizacion'),
            CAEFchVto: getTagValue(content, 'FchVto'),
            Resultado: 'A',
          }],
        },
      },
    };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : String(error);
    return { success: false, response: null, error: message };
  }
}

/**
 * Helper para extraer mensajes de error concatenados del XML.
 */
function extractErrorMsgs(xml: string): string {
  const msgs: string[] = [];
  const errMatches = xml.match(/<Msg>([^<]+)<\/Msg>/gi) || [];
  errMatches.forEach(m => {
    const text = /<Msg>([^<]+)<\/Msg>/i.exec(m)?.[1];
    if (text) msgs.push(text);
  });
  return msgs.join('; ') || 'Error reportado por AFIP';
}

