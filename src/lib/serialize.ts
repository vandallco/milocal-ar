
export function serialize(obj: any): any {
  try {
    if (obj === null || obj === undefined) return obj;
    
    if (obj instanceof Date) {
      return obj.toISOString();
    }
    
    if (typeof obj === 'object') {
      // Handle Prisma Decimal
      if (obj.constructor && (obj.constructor.name === 'Decimal' || obj.constructor.name === 'd')) {
        return Number(obj);
      }
      // Deep fallback for objects that look like Decimals
      if (obj.toFixed && obj.toNumber) {
        return obj.toNumber();
      }
      
      if (Array.isArray(obj)) {
        return obj.map(item => serialize(item));
      }
      
      const newObj: any = {};
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          newObj[key] = serialize(obj[key]);
        }
      }
      return newObj;
    }
    
    return obj;
  } catch (error) {
    console.error("Serialization Error:", error);
    return null; // Fallback seguro para un valor individual
  }
}

