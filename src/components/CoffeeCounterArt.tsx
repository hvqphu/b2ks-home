import { CoffeeIngredientId, CoffeeMenuItem } from '../types/b2ks';
import { CoffeeNpcAppearance } from '../game/coffeeShopData';

interface NpcCounterAvatarProps {
  appearance: CoffeeNpcAppearance;
  mood?: 'waiting' | 'happy' | 'confused';
  className?: string;
}

export function NpcCounterAvatar({
  appearance,
  mood = 'waiting',
  className = 'w-24 h-28',
}: NpcCounterAvatarProps) {
  const {
    skinTone,
    hairStyle,
    hairColor,
    shirtColor,
    collarColor,
    hat,
    glasses,
    mustache,
    rosyCheeks,
  } = appearance;

  return (
    <svg
      viewBox="0 0 120 135"
      className={className}
      aria-label={appearance.name}
      role="img"
    >
      {/* Back Hair Layer for long styles */}
      {hairStyle === 'wavy' && (
        <path
          d="M28 52 C24 72, 26 95, 36 100 L84 100 C94 95, 96 72, 92 52 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}
      {hairStyle === 'bob' && (
        <path
          d="M27 50 C25 68, 28 84, 37 87 L83 87 C92 84, 95 68, 93 50 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}
      {hairStyle === 'ponytail' && (
        <path
          d="M84 42 C102 44, 108 66, 98 88 C90 86, 86 72, 85 56 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}
      {hairStyle === 'bun' && (
        <circle
          cx="60"
          cy="19"
          r="13"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}

      {/* Shoulders & Shirt */}
      <path
        d="M20 132 C22 103, 38 92, 60 92 C82 92, 98 103, 100 132 Z"
        fill={shirtColor}
        stroke="#2D1B11"
        strokeWidth="2.8"
      />
      {/* Collar / Apron detail */}
      <path
        d="M45 93 L60 107 L75 93 Z"
        fill={collarColor}
        stroke="#2D1B11"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Neck */}
      <rect
        x="52"
        y="80"
        width="16"
        height="16"
        rx="6"
        fill={skinTone}
        stroke="#2D1B11"
        strokeWidth="2.3"
      />

      {/* Ears */}
      <circle cx="29" cy="59" r="6" fill={skinTone} stroke="#2D1B11" strokeWidth="2.3" />
      <circle cx="91" cy="59" r="6" fill={skinTone} stroke="#2D1B11" strokeWidth="2.3" />

      {/* Head */}
      <ellipse
        cx="60"
        cy="56"
        rx="30"
        ry="29"
        fill={skinTone}
        stroke="#2D1B11"
        strokeWidth="2.8"
      />

      {/* Rosy Cheeks */}
      {rosyCheeks && (
        <>
          <ellipse cx="40" cy="64" rx="5.5" ry="3.2" fill="#FCA5A5" opacity="0.7" />
          <ellipse cx="80" cy="64" rx="5.5" ry="3.2" fill="#FCA5A5" opacity="0.7" />
        </>
      )}

      {/* Eyes */}
      {mood === 'happy' ? (
        <>
          <path
            d="M41 56 Q46 50 51 56"
            fill="none"
            stroke="#2D1B11"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M69 56 Q74 50 79 56"
            fill="none"
            stroke="#2D1B11"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="46" cy="56" r="3.6" fill="#2D1B11" />
          <circle cx="74" cy="56" r="3.6" fill="#2D1B11" />
          <circle cx="44.8" cy="54.6" r="1.2" fill="#FFFFFF" />
          <circle cx="72.8" cy="54.6" r="1.2" fill="#FFFFFF" />
        </>
      )}

      {/* Eyebrows */}
      <path
        d={mood === 'confused' ? 'M39 48 Q45 50 51 47' : 'M39 48 Q45 45 51 48'}
        fill="none"
        stroke="#2D1B11"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={mood === 'confused' ? 'M69 47 Q75 50 81 48' : 'M69 48 Q75 45 81 48'}
        fill="none"
        stroke="#2D1B11"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Glasses */}
      {glasses && (
        <g stroke="#334155" strokeWidth="2.2" fill="rgba(255,255,255,0.22)">
          <circle cx="46" cy="56" r="8.2" />
          <circle cx="74" cy="56" r="8.2" />
          <line x1="54.2" y1="56" x2="65.8" y2="56" />
        </g>
      )}

      {/* Mustache */}
      {mustache && (
        <path
          d="M49 69 Q54 65 60 68 Q66 65 71 69 Q65 73 60 70 Q55 73 49 69 Z"
          fill="#CBD5E1"
          stroke="#475569"
          strokeWidth="1.4"
        />
      )}

      {/* Mouth */}
      {mood === 'happy' ? (
        <path
          d="M50 70 Q60 80 70 70 Z"
          fill="#DC2626"
          stroke="#2D1B11"
          strokeWidth="2.1"
        />
      ) : mood === 'confused' ? (
        <path
          d="M52 73 Q60 69 68 73"
          fill="none"
          stroke="#2D1B11"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M52 70 Q60 76 68 70"
          fill="none"
          stroke="#2D1B11"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}

      {/* Front Hair Styles */}
      {hairStyle === 'spiky' && (
        <path
          d="M29 49 C29 29, 44 20, 60 20 C76 20, 91 29, 91 49 L85 40 L76 46 L68 35 L58 45 L48 35 L38 45 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {hairStyle === 'parted' && (
        <path
          d="M29 50 C28 28, 43 20, 60 20 C78 20, 92 29, 91 50 C82 39, 68 36, 56 42 C46 37, 36 41, 29 50 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}
      {(hairStyle === 'bob' || hairStyle === 'bun' || hairStyle === 'ponytail' || hairStyle === 'wavy') && (
        <path
          d="M29 52 C29 28, 44 21, 60 21 C76 21, 91 28, 91 52 C81 40, 68 37, 60 44 C51 37, 39 40, 29 52 Z"
          fill={hairColor}
          stroke="#2D1B11"
          strokeWidth="2.5"
        />
      )}
      {hairStyle === 'curly' && (
        <g fill={hairColor} stroke="#2D1B11" strokeWidth="2.3">
          <circle cx="36" cy="37" r="9" />
          <circle cx="48" cy="29" r="10" />
          <circle cx="62" cy="27" r="10.5" />
          <circle cx="76" cy="30" r="9.5" />
          <circle cx="85" cy="39" r="8.5" />
        </g>
      )}
      {hairStyle === 'silver_side' && (
        <>
          <path
            d="M27 52 C26 39, 32 31, 39 34 L36 52 Z"
            fill={hairColor}
            stroke="#2D1B11"
            strokeWidth="2.2"
          />
          <path
            d="M93 52 C94 39, 88 31, 81 34 L84 52 Z"
            fill={hairColor}
            stroke="#2D1B11"
            strokeWidth="2.2"
          />
        </>
      )}

      {/* Hat / Accessories */}
      {hat === 'cap' && (
        <g>
          <path
            d="M29 39 C31 20, 89 20, 91 39 Z"
            fill="#0284C7"
            stroke="#2D1B11"
            strokeWidth="2.5"
          />
          <path
            d="M26 39 L97 39 C99 44, 83 45, 58 43 L26 42 Z"
            fill="#0369A1"
            stroke="#2D1B11"
            strokeWidth="2.3"
          />
        </g>
      )}
      {hat === 'beret' && (
        <g>
          <path
            d="M27 36 C25 18, 84 13, 93 32 C84 40, 42 40, 27 36 Z"
            fill="#E11D48"
            stroke="#2D1B11"
            strokeWidth="2.4"
          />
          <line x1="60" y1="15" x2="62" y2="21" stroke="#2D1B11" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {hat === 'headphones' && (
        <g>
          <path
            d="M26 55 C26 24, 94 24, 94 55"
            fill="none"
            stroke="#312E81"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="21" y="48" width="9" height="18" rx="4" fill="#6366F1" stroke="#2D1B11" strokeWidth="2" />
          <rect x="90" y="48" width="9" height="18" rx="4" fill="#6366F1" stroke="#2D1B11" strokeWidth="2" />
        </g>
      )}
      {hat === 'sunhat' && (
        <g>
          <ellipse cx="60" cy="34" rx="44" ry="8" fill="#FDE047" stroke="#2D1B11" strokeWidth="2.3" />
          <path d="M37 33 C39 17, 81 17, 83 33 Z" fill="#FACC15" stroke="#2D1B11" strokeWidth="2.3" />
          <path d="M37 30 L83 30" stroke="#0D9488" strokeWidth="3.5" />
        </g>
      )}
      {hat === 'chef_band' && (
        <path
          d="M30 39 Q60 33 90 39 L89 45 Q60 40 31 45 Z"
          fill="#EF4444"
          stroke="#2D1B11"
          strokeWidth="2"
        />
      )}

      {/* Happy Thumbs Up Hand */}
      {mood === 'happy' && (
        <g transform="translate(88, 92)">
          <circle cx="12" cy="14" r="11" fill="#FEF3C7" stroke="#2D1B11" strokeWidth="2.3" />
          <path
            d="M9 17 L9 10 C9 7, 13 7, 13 10 L13 13 L17 13 C19 13, 19 20, 16 20 L8 20 Z"
            fill={skinTone}
            stroke="#2D1B11"
            strokeWidth="1.8"
          />
        </g>
      )}
    </svg>
  );
}

interface CounterPrepItemVisualProps {
  trayIngredients: CoffeeIngredientId[];
  orderItems: Array<{ menuId: string; qty: number }>;
  isBrewing: boolean;
  isReady: boolean;
  visitorDrink?: CoffeeMenuItem | null;
}

export function CounterPrepItemVisual({
  trayIngredients,
  orderItems,
  isBrewing,
  isReady,
  visitorDrink,
}: CounterPrepItemVisualProps) {
  const effectiveIngredients: CoffeeIngredientId[] = visitorDrink
    ? visitorDrink.ingredients
    : trayIngredients;

  const hasCup = effectiveIngredients.includes('cup');
  const hasPlate = effectiveIngredients.includes('plate');
  const hasEspresso = effectiveIngredients.includes('espresso');
  const hasWater = effectiveIngredients.includes('water');
  const hasMilk = effectiveIngredients.includes('milk');
  const hasMatcha = effectiveIngredients.includes('matcha');
  const hasFoam = effectiveIngredients.includes('foam');
  const hasIce = effectiveIngredients.includes('ice');
  const hasChoco = effectiveIngredients.includes('choco');
  const hasCaramel = effectiveIngredients.includes('caramel');
  const hasPastry = effectiveIngredients.includes('pastry');
  const hasButter = effectiveIngredients.includes('butter');
  const hasCream = effectiveIngredients.includes('cream');

  const needsDrink = visitorDrink
    ? visitorDrink.category !== 'pastry'
    : orderItems.some((it) => it.menuId !== 'croissant' && it.menuId !== 'choco_muffin' && it.menuId !== 'cheese_cake');
  const needsPastry = visitorDrink
    ? visitorDrink.category === 'pastry'
    : orderItems.some((it) => it.menuId === 'croissant' || it.menuId === 'choco_muffin' || it.menuId === 'cheese_cake');
  const needsChocoPastry = visitorDrink
    ? visitorDrink.id === 'choco_muffin'
    : orderItems.some((it) => it.menuId === 'choco_muffin');

  const isEmpty = effectiveIngredients.length === 0;

  return (
    <div className="relative flex items-end justify-center gap-3 px-4 py-1.5 min-h-[76px]">
      {/* Dark Rubber Espresso Mat / Wooden Serving Board */}
      <div
        className={`absolute inset-x-1 bottom-0 h-5 rounded-lg border-2 shadow-inner transition-colors ${
          isReady
            ? 'bg-amber-200 border-[#78350F]'
            : 'bg-stone-800 border-stone-950'
        }`}
      />

      {isEmpty && (
        <div className="relative z-10 pb-2 text-[11px] font-bold text-amber-100/90 drop-shadow">
          Khay pha chế sẵn sàng
        </div>
      )}

      {/* Live Beverage Glass on Counter Mat */}
      {(hasCup || (isReady && needsDrink)) && (
        <div className="relative z-10 flex flex-col items-center">
          {(isBrewing || isReady) && (
            <div className="flex gap-1 -mb-1 text-xs text-amber-100/80 animate-bounce" aria-hidden="true">
              <span>~</span>
              <span>~</span>
            </div>
          )}
          <svg viewBox="0 0 64 72" className="w-13 h-15 drop-shadow-md">
            {/* Glass body */}
            <path
              d="M16 14 L48 14 L43 62 C42.5 65, 21.5 65, 21 62 Z"
              fill="rgba(255,255,255,0.72)"
              stroke="#451A03"
              strokeWidth="2.5"
            />
            {/* Bottom Coffee / Matcha / Water Layers */}
            {hasEspresso && (
              <path d="M20 41 L44 41 L42.5 60 C42 62, 22 62, 21.5 60 Z" fill="#5C280B" />
            )}
            {hasMatcha && (
              <path d="M19.5 38 L44.5 38 L42.5 60 C42 62, 22 62, 21.5 60 Z" fill="#22C55E" />
            )}
            {hasWater && (
              <path d="M18.5 28 L45.5 28 L44 45 L20 45 Z" fill="rgba(125,211,252,0.58)" />
            )}
            {hasMilk && (
              <path d="M18 25 L46 25 L44.2 44 L19.8 44 Z" fill="#FFFDF7" />
            )}
            {hasChoco && (
              <path d="M21 30 Q28 38 35 30 Q41 37 44 29" fill="none" stroke="#451A03" strokeWidth="3.2" strokeLinecap="round" />
            )}
            {hasCaramel && (
              <path d="M21 26 Q29 34 36 25 Q42 33 45 25" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            )}
            {/* Ice Cubes */}
            {hasIce && (
              <g fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.4" opacity="0.9">
                <rect x="22" y="20" width="8" height="8" rx="1.5" transform="rotate(-12 26 24)" />
                <rect x="33" y="19" width="8" height="8" rx="1.5" transform="rotate(14 37 23)" />
              </g>
            )}
            {/* Whipped Foam Cap */}
            {hasFoam && (
              <path
                d="M16 18 Q24 8 32 14 Q40 8 48 18 Q40 23 32 21 Q24 23 16 18 Z"
                fill="#FFFFFF"
                stroke="#D6D3D1"
                strokeWidth="1.5"
              />
            )}
            {/* Glass rim */}
            <ellipse cx="32" cy="14" rx="16" ry="3.2" fill="rgba(255,255,255,0.45)" stroke="#451A03" strokeWidth="2.2" />
          </svg>
        </div>
      )}

      {/* Live Pastry Plate on Counter Mat */}
      {(hasPlate || (isReady && needsPastry)) && (
        <div className="relative z-10 flex flex-col items-center">
          <svg viewBox="0 0 76 54" className="w-16 h-12 drop-shadow-md">
            {/* Ceramic Dish */}
            <ellipse cx="38" cy="40" rx="33" ry="10" fill="#FFFFFF" stroke="#57534E" strokeWidth="2.3" />
            <ellipse cx="38" cy="39" rx="24" ry="6" fill="#F5F5F4" stroke="#D6D3D1" strokeWidth="1.3" />
            {/* Baked Pastry Base */}
            {hasPastry && (
              <g>
                <path
                  d="M17 36 C19 21, 57 21, 59 36 C51 40, 25 40, 17 36 Z"
                  fill="#EA580C"
                  stroke="#7C2D12"
                  strokeWidth="2.2"
                />
                <path d="M27 26 Q31 33 28 38" stroke="#9A3412" strokeWidth="1.8" fill="none" />
                <path d="M47 26 Q44 33 46 38" stroke="#9A3412" strokeWidth="1.8" fill="none" />
              </g>
            )}
            {/* Butter / Choco / Cheese Frosting */}
            {hasButter && (
              <rect x="33" y="20" width="11" height="7" rx="1.8" fill="#FDE047" stroke="#A16207" strokeWidth="1.6" />
            )}
            {hasChoco && needsChocoPastry && (
              <path d="M24 28 Q31 20 38 25 Q45 20 52 28" fill="none" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {hasCream && (
              <path
                d="M25 27 C27 18, 49 18, 51 27 Q44 32 38 29 Q32 32 25 27 Z"
                fill="#FFFBEB"
                stroke="#D97706"
                strokeWidth="1.7"
              />
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
