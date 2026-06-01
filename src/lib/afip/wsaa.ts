import forge from 'node-forge';
import { AfipConfig, WSAAAuthResponse } from './types';
import { logger } from '@/lib/logger';

/**
 * Genera el XML del Ticket Request Authorization (TRA) para un servicio específico (ej: wsfe).
 */
function generateTRA(service: string): string {
  const now = new Date();
  const exp = new Date();
  exp.setHours(exp.getHours() + 12); // Validez de 12 horas

  const genTime = formatWSAATimestamp(now);
  const expTime = formatWSAATimestamp(exp);

  return `<?xml version="1.0" encoding="UTF-8"?>
<loginTicketRequest version="1.0">
  <header>
    <uniqueId>${Date.now()}</uniqueId>
    <generationTime>${genTime}</generationTime>
    <expirationTime>${expTime}</expirationTime>
  </header>
  <service>${service}</service>
</loginTicketRequest>`;
}

/**
 * Formatea timestamp para WSAA siguiendo el estándar de AFIP: 
 * YYYY-MM-DDTHH:MM:SS-03:00 (Ubicación Argentina)
 */
function formatWSAATimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  
  // Argentina es UTC-3 fijo para AFIP en la mayoría de sus web services
  const offsetSign = "-";
  const offsetHours = "03";
  const offsetMins = "00";
  
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${offsetSign}${offsetHours}:${offsetMins}`;
}

/**
 * Firma el TRA con PKCS#7/CMS usando el certificado (.crt) y la clave privada (.key).
 * Retorna el CMS en formato Base64.
 */
function signTRA(tra: string, certPem: string, keyPem: string): string {
  const certificate = forge.pki.certificateFromPem(certPem);
  const privateKey = forge.pki.privateKeyFromPem(keyPem);

  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(tra, 'utf8');
  p7.addCertificate(certificate);
  p7.addSigner({
    key: privateKey,
    certificate: certificate,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      {
        type: forge.pki.oids.contentType,
        value: forge.pki.oids.data,
      },
      {
        type: forge.pki.oids.signingTime,
        value: new Date() as any,
      },
      {
        type: forge.pki.oids.messageDigest,
      },
    ],
  });

  p7.sign({ detached: true });

  // Codificar a DER y luego a Base64
  const der = forge.asn1.toDer(p7.toAsn1()).getBytes();
  return forge.util.encode64(der);
}

/**
 * Parsea rústicamente la respuesta SOAP del WSAA para extraer Token y Sign.
 */
function parseWSAAResponse(xml: string): WSAAAuthResponse {
  const getToken = /<token>([^<]+)<\/token>/i.exec(xml);
  const getSign = /<sign>([^<]+)<\/sign>/i.exec(xml);
  const getGenTime = /<generationTime>([^<]+)<\/generationTime>/i.exec(xml);
  const getExpTime = /<expirationTime>([^<]+)<\/expirationTime>/i.exec(xml);

  return {
    Token: getToken?.[1]?.trim() || '',
    Sign: getSign?.[1]?.trim() || '',
    GenerationTime: getGenTime?.[1]?.trim() || '',
    ExpirationTime: getExpTime?.[1]?.trim() || '',
  };
}

/**
 * Realiza el login al WSAA de AFIP para obtener el Ticket de Acceso (Token y Sign).
 */
export async function wsaaLogin(
  certPem: string,
  keyPem: string,
  config: AfipConfig,
  service: string = 'wsfe'
): Promise<{
  success: boolean;
  auth: WSAAAuthResponse | null;
  error?: string;
}> {
  try {
    // 1. Generar XML del TRA
    const tra = generateTRA(service);

    // 2. Firmar TRA con PKCS#7
    const cms = signTRA(tra, certPem, keyPem);

    // 3. Construir sobre SOAP
    const soapEnvelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:wsaa="http://wsaa.view.sua.dvadac.desein.afip.gov.ar">
  <soapenv:Header/>
  <soapenv:Body>
    <wsaa:loginCms>
      <wsaa:in0>${cms}</wsaa:in0>
    </wsaa:loginCms>
  </soapenv:Body>
</soapenv:Envelope>`;

    // 4. Enviar solicitud mediante fetch nativo
    const response = await fetch(config.wsaaUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': '""',
      },
      body: soapEnvelope,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`WSAA HTTP ${response.status}: ${errorText}`);
    }

    const responseXml = await response.text();

    // 5. Parsear y validar respuesta
    const auth = parseWSAAResponse(responseXml);

    if (!auth.Token || !auth.Sign) {
      throw new Error('WSAA no retornó Token ni Sign válidos. Verifique certificados y CUIT.');
    }

    return { success: true, auth };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    logger.error("[AFIP WSAA] Error:", message);
    return {
      success: false,
      auth: null,
      error: `WSAA Login falló: ${message}`,
    };
  }
}

