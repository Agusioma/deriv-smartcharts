import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import React from 'react';
import {
    AREA_CHART_TYPE_ID,
    AREA_COLORS,
    AREA_FILL,
    AREA_FILLS,
    AREA_GRADIENT_START_OPACITY,
    AREA_THICKNESSES,
} from 'src/constants/areaStyle';
import { useStores } from 'src/store';
import { localize } from 'src/translations';

/**
 * The sample series drawn in the fill previews - a plausible price line rather than a
 * decorative zig-zag, so the two tiles read as the chart they configure.
 *
 * Traced in the preview's own 96x48 viewBox, insets left for the stroke's own width at
 * the thickest setting.
 */
const PREVIEW_LINE = 'M2 35 L11 30 L20 33 L29 22 L38 27 L47 14 L56 20 L65 10 L74 15 L83 7 L94 12';
const PREVIEW_WIDTH = 96;
const PREVIEW_HEIGHT = 48;

/** The line path closed down to the baseline, which is what the gradient fills. */
const PREVIEW_AREA = `${PREVIEW_LINE} L${PREVIEW_WIDTH - 2} ${PREVIEW_HEIGHT} L2 ${PREVIEW_HEIGHT} Z`;

/**
 * A miniature of the chart as configured: the selected colour and thickness, with or
 * without the gradient beneath the line.
 *
 * `currentColor` throughout, so the whole preview follows the `color` the tile's CSS
 * resolves - the chosen swatch, or the theme's own area colour for "Default", which has
 * no hex of its own and differs between light and dark.
 */
const AreaPreview = ({ hasGradient, thickness }: { hasGradient: boolean; thickness: number }) => {
    // Namespaced per instance: several previews (and several charts) share a document,
    // and a duplicated gradient id would have them all painting the first one's fill.
    const gradientId = `sc-area-preview-${React.useId()}`;

    return (
        <svg
            className='sc-area-style__preview'
            viewBox={`0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`}
            preserveAspectRatio='none'
            aria-hidden='true'
            focusable='false'
        >
            {hasGradient && (
                <>
                    <defs>
                        <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
                            <stop offset='0%' stopColor='currentColor' stopOpacity={AREA_GRADIENT_START_OPACITY} />
                            <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
                        </linearGradient>
                    </defs>
                    <path d={PREVIEW_AREA} fill={`url(#${gradientId})`} />
                </>
            )}
            <path
                d={PREVIEW_LINE}
                fill='none'
                stroke='currentColor'
                strokeWidth={thickness}
                strokeLinejoin='round'
                strokeLinecap='round'
                // The preview is stretched to the tile (`preserveAspectRatio: none`), which
                // would scale the stroke unevenly with it. This keeps it at its nominal
                // width, so "Thin/Medium/Thick" read as the pixel weights they are.
                vectorEffect='non-scaling-stroke'
            />
        </svg>
    );
};

/** One selectable cell. `aria-pressed` matches the chart-type tiles above it. */
const Option = ({
    label,
    selected,
    onSelect,
    className,
    children,
}: {
    label: string;
    selected: boolean;
    onSelect: () => void;
    className: string;
    children: React.ReactNode;
}) => (
    <button
        type='button'
        className={classNames(className, { [`${className}--active`]: selected })}
        aria-pressed={selected}
        aria-label={label}
        onClick={onSelect}
    >
        {children}
    </button>
);

/**
 * A labelled set of mutually exclusive cells.
 *
 * `aria-label` rather than `aria-labelledby`: the visible label is a plain span, and
 * naming the group directly avoids threading a generated id through for a string that is
 * already to hand - which is also why the label is taken once and used for both.
 */
const Group = ({
    label,
    className,
    cellsClassName,
    children,
}: {
    label: string;
    className?: string;
    cellsClassName: string;
    children: React.ReactNode;
}) => (
    <div className={classNames('sc-area-style__group', className)}>
        <span className='sc-area-style__label'>{label}</span>
        <div className={cellsClassName} role='group' aria-label={label}>
            {children}
        </div>
    </div>
);

/** The controls themselves - see `AreaStyleSection` for the disclosure around them. */
const AreaStyleControls = observer(() => {
    const { areaStyle } = useStores();
    const { fill, color, colorId, thicknessId, thickness, setFill, setColor, setThickness } = areaStyle;

    return (
        <div className='sc-area-style'>
            <Group label={localize('Fill')} cellsClassName='sc-area-style__fills'>
                {AREA_FILLS.map(option => (
                    <Option
                        key={option.id}
                        className='sc-area-style__fill'
                        label={localize(option.label)}
                        selected={fill === option.id}
                        onSelect={() => setFill(option.id)}
                    >
                        <span
                            className='sc-area-style__fill__canvas'
                            // The preview shows the colour that is actually selected, so
                            // the two tiles differ only in the fill they name.
                            style={{ color }}
                        >
                            <AreaPreview hasGradient={option.id === AREA_FILL.GRADIENT} thickness={thickness} />
                        </span>
                        <span className='sc-area-style__fill__label'>{localize(option.label)}</span>
                    </Option>
                ))}
            </Group>

            {/* Colour and thickness share a row where there is width for both - stacking
                all three groups pushed the time intervals out of the desktop modal. The
                row wraps when there isn't, which is the mobile sheet's case. */}
            <div className='sc-area-style__row'>
                {/* "Color", not "Colour": the key already exists in every locale,
                    translated for the indicator settings. */}
                <Group
                    label={localize('Color')}
                    className='sc-area-style__group--colour'
                    cellsClassName='sc-area-style__colours'
                >
                    {AREA_COLORS.map(option => (
                        <Option
                            key={option.id}
                            className='sc-area-style__colour'
                            label={localize(option.label)}
                            selected={colorId === option.id}
                            onSelect={() => setColor(option.id)}
                        >
                            {/* "Default" has no hex of its own: it leaves the engine on
                                the theme's area colour, so the swatch falls through to
                                the CSS value of that same token. */}
                            <span className='sc-area-style__colour__swatch' style={{ background: option.color }} />
                        </Option>
                    ))}
                </Group>

                <Group
                    label={localize('Line thickness')}
                    className='sc-area-style__group--thickness'
                    cellsClassName='sc-area-style__thicknesses'
                >
                    {AREA_THICKNESSES.map(option => (
                        <Option
                            key={option.id}
                            className='sc-area-style__thickness'
                            label={localize(option.label)}
                            selected={thicknessId === option.id}
                            onSelect={() => setThickness(option.id)}
                        >
                            <span
                                className='sc-area-style__thickness__line'
                                style={{ blockSize: option.thickness, color }}
                            />
                            <span className='sc-area-style__thickness__label'>{localize(option.label)}</span>
                        </Option>
                    ))}
                </Group>
            </div>
        </div>
    );
});

/**
 * The Area settings section. Always open: there is no collapse control.
 * It only animates in and out when the chart type changes to or from Area.
 */
const AreaStyleSection = observer(() => {
    const { chartType } = useStores();
    const isAreaChart = chartType.type?.id === AREA_CHART_TYPE_ID;

    const contentRef = React.useRef<HTMLDivElement>(null);
    const [height, setHeight] = React.useState<number>();

    React.useEffect(() => {
        const contentEl = contentRef.current;
        if (!contentEl) return;

        const measure = () => setHeight(contentEl.getBoundingClientRect().height);

        let resizeObserver: ResizeObserver | undefined;
        // One frame past mount, so the read cannot land inside the sheet's own entrance.
        const frame = requestAnimationFrame(() => {
            measure();
            resizeObserver = new ResizeObserver(measure);
            resizeObserver.observe(contentEl);
        });

        return () => {
            cancelAnimationFrame(frame);
            resizeObserver?.disconnect();
        };
    }, []);

    return (
        <div
            className={classNames('sc-area-settings-reveal', {
                'sc-area-settings-reveal--hidden': !isAreaChart,
                'sc-area-settings-reveal--animated': height !== undefined,
            })}
            style={{
                maxBlockSize: isAreaChart ? height : 0,
                visibility: isAreaChart ? 'visible' : 'hidden',
            }}
        >
            <div className='sc-area-settings-reveal__content' ref={contentRef}>
                <div className='sc-quill-dialog__divider' />

                <section className='sc-chart-type-dialog__section sc-area-settings'>
                    <h2 className='sc-quill-dialog__heading'>{localize('Area settings')}</h2>
                    <div className='sc-area-settings__panel'>
                        <AreaStyleControls />
                    </div>
                </section>
            </div>
        </div>
    );
});

export default AreaStyleSection;