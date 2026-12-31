import type {
  DesignBadgeStyle,
  DesignBottomNavStyle,
  DesignButtonShape,
  DesignCardStyle,
  DesignCoverStyle,
  DesignFooterLayout,
  DesignHeaderLayout,
  DesignImageRatio,
  DesignLogoMode,
  DesignSectionHeadingStyle,
  DesignTone,
} from '../types/store';

export function HeaderWireframe({ layout, color }: { layout: DesignHeaderLayout; color: string }) {
  return (
    <div className="w-full h-11 rounded-md border border-[#E2E8F0] bg-[#FAFAFA] overflow-hidden flex flex-col">
      {layout === 'overlay' ? (
        <div className="relative flex-1 bg-gradient-to-b from-[#CBD5E1] to-[#E2E8F0]">
          <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between">
            <span className="w-4 h-1.5 rounded-full bg-white/90" />
            <span className="w-5 h-2 rounded-sm" style={{ backgroundColor: color }} />
            <span className="w-2.5 h-2 rounded-sm bg-white/90" />
          </div>
        </div>
      ) : layout === 'floating_pill' ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-1 px-1.5 bg-[#F1F5F9]">
          <div className="w-full h-4 rounded-full bg-white border border-[#CBD5E1] px-1.5 flex items-center justify-between shadow-sm">
            <span className="w-2 h-1.5 rounded-sm bg-[#94A3B8]" />
            <span className="w-5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="w-2 h-1.5 rounded-sm bg-[#94A3B8]" />
          </div>
        </div>
      ) : (
        <>
          <div className="h-4 px-1.5 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-1">
            {layout === 'centered' ? (
              <>
                <span className="w-2.5 h-1 rounded bg-[#CBD5E1]" />
                <span className="w-6 h-1.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="w-2.5 h-1 rounded bg-[#CBD5E1]" />
              </>
            ) : layout === 'search_first' ? (
              <>
                <span className="w-3.5 h-1.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="flex-1 h-2 rounded-full bg-[#F1F5F9] border border-[#CBD5E1]" />
                <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
              </>
            ) : (
              <>
                <span className="w-5 h-1.5 rounded-sm" style={{ backgroundColor: color }} />
                <div className="flex items-center gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#CBD5E1]" />
                  <span className="w-2 h-1.5 rounded-sm bg-[#94A3B8]" />
                </div>
              </>
            )}
          </div>
          <div className="flex-1 px-1.5 flex items-center justify-center gap-1">
            {layout === 'category_row' ? (
              <div className="flex gap-1 w-full justify-center">
                <span className="w-4 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="w-4 h-1.5 rounded-full bg-[#CBD5E1]" />
                <span className="w-4 h-1.5 rounded-full bg-[#CBD5E1]" />
                <span className="w-3 h-1.5 rounded-full bg-[#CBD5E1]" />
              </div>
            ) : layout === 'category_circles' ? (
              <div className="flex gap-1.5 items-center justify-center">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="w-3.5 h-3.5 rounded-full border border-[#94A3B8] bg-white"
                  />
                ))}
              </div>
            ) : (
              <div className="w-full h-3 rounded bg-[#E2E8F0]/70" />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ToneWireframe({ tone, color }: { tone: DesignTone; color: string }) {
  const bg = tone === 'dark' ? '#0F172A' : tone === 'brand' ? color : '#FFFFFF';
  const line = tone === 'light' ? '#334155' : '#FFFFFF';
  return (
    <div className="w-full h-8 rounded-md border border-[#E2E8F0] overflow-hidden flex flex-col">
      <div className="h-3.5 px-1.5 flex items-center justify-between" style={{ backgroundColor: bg }}>
        <span className="w-4 h-1 rounded-full" style={{ backgroundColor: line, opacity: 0.9 }} />
        <span className="w-2 h-1 rounded-full" style={{ backgroundColor: line, opacity: 0.6 }} />
      </div>
      <div className="flex-1 bg-[#F8FAFC]" />
    </div>
  );
}

export function LogoModeWireframe({ mode, color }: { mode: DesignLogoMode; color: string }) {
  return (
    <div className="flex items-center justify-center gap-1 h-6">
      {mode !== 'name_only' && (
        <span className="w-3.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: color }} />
      )}
      {mode !== 'logo_only' && (
        <span className="text-[11px] font-extrabold text-[#0B1120] whitespace-nowrap">متجري</span>
      )}
    </div>
  );
}

export function CardWireframe({ style, color }: { style: DesignCardStyle; color: string }) {
  if (style === 'horizontal') {
    return (
      <div className="w-full h-11 rounded-md border border-[#E2E8F0] bg-white p-1 flex items-center gap-1.5">
        <div className="w-8 h-full rounded bg-[#E2E8F0] shrink-0" />
        <div className="flex-1 space-y-1">
          <div className="h-1.5 w-4/5 rounded bg-[#CBD5E1]" />
          <div className="h-1.5 w-1/2 rounded" style={{ backgroundColor: color, opacity: 0.8 }} />
        </div>
      </div>
    );
  }
  return (
    <div
      className={`w-full h-11 rounded-md overflow-hidden p-1 flex flex-col gap-1 ${
        style === 'bordered'
          ? 'border border-[#CBD5E1] bg-white'
          : style === 'soft'
            ? 'bg-[#F1F5F9]'
            : style === 'minimal'
              ? 'bg-transparent'
              : 'border border-[#E2E8F0] bg-white'
      }`}
    >
      <div className="relative flex-1 rounded-sm bg-[#E2E8F0] overflow-hidden">
        {style === 'overlay_card' && (
          <div className="absolute inset-x-1 bottom-0.5 h-2.5 rounded-sm bg-white/95 flex items-center justify-between px-1">
            <span className="w-4 h-1 rounded bg-[#64748B]" />
            <span className="w-2.5 h-1 rounded" style={{ backgroundColor: color }} />
          </div>
        )}
      </div>
      {style !== 'overlay_card' && (
        <div className="flex items-center justify-between gap-1 px-0.5">
          <div className="space-y-0.5 flex-1">
            <div className="h-1 w-3/4 rounded bg-[#94A3B8]" />
            {style === 'with_variants' && (
              <div className="flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F172A]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
              </div>
            )}
            {style === 'with_brand' && <div className="h-1 w-1/3 rounded bg-[#CBD5E1]" />}
          </div>
          {style === 'with_qty' ? (
            <span className="text-[7px] font-bold px-1 rounded border border-[#CBD5E1] text-[#334155]">
              +1-
            </span>
          ) : (
            <span className="w-2.5 h-1 rounded" style={{ backgroundColor: color }} />
          )}
        </div>
      )}
    </div>
  );
}

export function BadgeWireframe({ style, color }: { style: DesignBadgeStyle; color: string }) {
  return (
    <div className="h-7 flex items-center justify-center rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
      <span
        className="text-[9px] font-extrabold px-2 py-0.5 rounded-full"
        style={
          style === 'filled'
            ? { backgroundColor: color, color: '#FFFFFF' }
            : style === 'outlined'
              ? { border: `1.5px solid ${color}`, color }
              : { backgroundColor: `${color}1F`, color }
        }
      >
        خصم 20%
      </span>
    </div>
  );
}

export function CoverWireframe({ style, color }: { style: DesignCoverStyle; color: string }) {
  return (
    <div
      className="w-full h-11 rounded-md border border-[#E2E8F0] overflow-hidden relative flex items-center justify-center p-1"
      style={{
        backgroundColor:
          style === 'text_on_image'
            ? '#64748B'
            : style === 'brand_card'
              ? color
              : '#F1F5F9',
      }}
    >
      <div className="text-center space-y-1">
        <div
          className="h-1.5 w-10 mx-auto rounded-full"
          style={{ backgroundColor: style === 'soft_card' ? '#0F172A' : '#FFFFFF' }}
        />
        <div
          className="h-1 w-6 mx-auto rounded-full opacity-80"
          style={{ backgroundColor: style === 'soft_card' ? '#64748B' : '#FFFFFF' }}
        />
      </div>
    </div>
  );
}

export function BottomNavWireframe({ style, color }: { style: DesignBottomNavStyle; color: string }) {
  return (
    <div className="w-full h-8 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col justify-end overflow-hidden">
      <div
        className={`flex items-center justify-around bg-white border-[#CBD5E1] ${
          style === 'floating'
            ? 'mx-1.5 mb-1 h-3.5 rounded-full border shadow-sm'
            : 'h-3.5 border-t'
        }`}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: i === 0 ? color : '#CBD5E1' }}
          />
        ))}
      </div>
    </div>
  );
}

export function FooterWireframe({ layout, color }: { layout: DesignFooterLayout; color: string }) {
  return (
    <div className="w-full h-11 rounded-md border border-[#E2E8F0] bg-[#F1F5F9] p-1.5 flex flex-col justify-center gap-1">
      {layout === 'columns' && (
        <div className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1">
              <div className="h-1 w-full rounded bg-[#64748B]" />
              <div className="h-1 w-2/3 rounded bg-[#CBD5E1]" />
            </div>
          ))}
        </div>
      )}
      {layout === 'centered' && (
        <div className="flex flex-col items-center gap-1">
          <div className="h-1.5 w-8 rounded" style={{ backgroundColor: color }} />
          <div className="flex gap-1">
            <span className="w-4 h-1 rounded bg-[#94A3B8]" />
            <span className="w-4 h-1 rounded bg-[#94A3B8]" />
            <span className="w-4 h-1 rounded bg-[#94A3B8]" />
          </div>
        </div>
      )}
      {layout === 'big_name' && (
        <div className="h-5 rounded bg-[#0F172A] flex items-center justify-center">
          <span className="text-[7px] font-black tracking-wider text-white">BRAND</span>
        </div>
      )}
      {layout === 'single_line' && (
        <div className="flex items-center justify-between gap-1 px-1">
          <span className="w-6 h-1.5 rounded bg-[#334155]" />
          <div className="flex gap-0.5">
            <span className="w-2.5 h-1 rounded bg-[#94A3B8]" />
            <span className="w-2.5 h-1 rounded bg-[#94A3B8]" />
          </div>
        </div>
      )}
      {layout === 'accordion' && (
        <div className="space-y-1">
          <div className="h-1.5 w-full rounded bg-white border border-[#CBD5E1]" />
          <div className="h-1.5 w-full rounded bg-white border border-[#CBD5E1]" />
          <div className="h-1.5 w-full rounded bg-white border border-[#CBD5E1]" />
        </div>
      )}
      {layout === 'shop_card' && (
        <div className="flex items-center gap-1 bg-white rounded border border-[#CBD5E1] p-1">
          <span className="w-4 h-4 rounded-sm shrink-0" style={{ backgroundColor: color }} />
          <div className="flex-1 space-y-0.5">
            <div className="h-1 w-2/3 rounded bg-[#334155]" />
            <div className="h-1 w-1/2 rounded bg-[#CBD5E1]" />
          </div>
        </div>
      )}
    </div>
  );
}

export function SectionHeadingWireframe({
  style,
  color,
}: {
  style: DesignSectionHeadingStyle;
  color: string;
}) {
  return (
    <div className="w-full h-7 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2 flex items-center">
      {style === 'centered' && (
        <div className="w-8 h-1.5 mx-auto rounded-full bg-[#334155]" />
      )}
      {style === 'side' && (
        <div className="w-8 h-1.5 rounded-full bg-[#334155]" />
      )}
      {style === 'lined' && (
        <div className="w-full flex items-center gap-1">
          <span className="flex-1 h-px bg-[#94A3B8]" />
          <span className="w-6 h-1.5 rounded-full bg-[#334155]" />
          <span className="flex-1 h-px bg-[#94A3B8]" />
        </div>
      )}
      {style === 'accent_bar' && (
        <div className="flex items-center gap-1">
          <span className="w-1 h-3.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="w-8 h-1.5 rounded-full bg-[#334155]" />
        </div>
      )}
      {style === 'large_simple' && (
        <div className="w-10 h-2.5 rounded-sm bg-[#0F172A]" />
      )}
    </div>
  );
}

export function RadiusWireframe({ px, color }: { px: number; color: string }) {
  return (
    <div className="h-7 flex items-center justify-center">
      <div
        className="w-9 h-6 border-2 bg-white"
        style={{ borderRadius: `${Math.min(px, 12)}px`, borderColor: color }}
      />
    </div>
  );
}

export function ButtonShapeWireframe({
  shape,
  radiusPx,
  color,
}: {
  shape: DesignButtonShape;
  radiusPx: number;
  color: string;
}) {
  return (
    <div className="h-7 flex items-center justify-center">
      <div
        className="px-3.5 py-1 text-[9px] font-bold text-white"
        style={{
          backgroundColor: color,
          borderRadius: shape === 'pill' ? '9999px' : `${Math.min(radiusPx, 10)}px`,
        }}
      >
        اطلب
      </div>
    </div>
  );
}

export function ImageRatioWireframe({ ratio }: { ratio: DesignImageRatio }) {
  return (
    <div className="h-10 flex items-center justify-center">
      <div
        className={`rounded-sm border-2 border-[#64748B] bg-[#E2E8F0] ${
          ratio === 'square' ? 'w-7 h-7' : 'w-6 h-8'
        }`}
      />
    </div>
  );
}
