export interface ProductOffer {
  id: string;
  name: string;
  brand: string;
  price: number;
  oldPrice?: number;
  unit: string;
  source: string;
  category: string;
  isPromotion: boolean;
  imageUrl?: string;
}

