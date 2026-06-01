import { redirect } from 'next/navigation';

export default async function MayoristaFavoritosRedirect() {
  redirect('/minorista/mayoristas?tab=favoritos');
}

