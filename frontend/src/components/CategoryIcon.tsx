import React from 'react';
import {
  Smartphone, Laptop, Shirt, Footprints, Watch, Sparkles,
  Sofa, UtensilsCrossed, Dumbbell, ShoppingBasket, Package,
} from 'lucide-react';

export const CategoryIcon: React.FC<{ name?: string; className?: string }> = ({ name, className = 'h-5 w-5' }) => {
  switch (name) {
    case 'Smartphone': return <Smartphone className={className} />;
    case 'Laptop': return <Laptop className={className} />;
    case 'Shirt': return <Shirt className={className} />;
    case 'Footprints': return <Footprints className={className} />;
    case 'Watch': return <Watch className={className} />;
    case 'Sparkles': return <Sparkles className={className} />;
    case 'Sofa': return <Sofa className={className} />;
    case 'UtensilsCrossed': return <UtensilsCrossed className={className} />;
    case 'Dumbbell': return <Dumbbell className={className} />;
    case 'ShoppingBasket': return <ShoppingBasket className={className} />;
    default: return <Package className={className} />;
  }
};
