import { ArrowLeft, Download } from 'lucide-react';
import type { SkinGeometry } from '../utils/templateGeometry';

interface CuttingGuideViewProps {
  geometry: SkinGeometry;
  onBackToEditor: () => void;
  onGoToA4: () => void;
  onExportPdf: () => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Настройте печать строго в масштабе 100%',
    body: 'Откройте скачанный PDF-файл в Adobe Acrobat, системном просмотрщике или браузере. В окне печати обязательно выберите «Реальный размер» / «Масштаб 100%» и снимите галочку «По размеру страницы» — иначе принтер сожмёт шаблон на 3–5%, и вставка окажется меньше чехла.',
  },
  {
    num: '02',
    title: 'Проверьте контрольную линейку 100 мм',
    body: 'Внизу листа A4 напечатана калибровочная шкала ровно на 100 мм (10 см). Приложите обычную линейку до того, как браться за ножницы. Если отрезок равен 10 см — размеры iPhone 17 Pro воспроизведены с точностью до долей миллиметра.',
  },
  {
    num: '03',
    title: 'Выберите бумагу плотностью 120–180 г/м²',
    body: 'Матовая фотобумага 140–170 г/м² или гладкий дизайнерский картон дают насыщенный цвет и не прилипают пятнами к прозрачному силикону. Избегайте глянцевой бумаги (на ней под силиконом появляются «мокрые» разводы) и картона толще 220 г/м².',
  },
  {
    num: '04',
    title: 'Вырезайте по внешнему контуру с запасом вылета',
    body: 'Шаблон закрывает только нижнюю панель ниже плато камеры iPhone 17 Pro — никаких сложных внутренних вырезов и хрупких перемычек. Прямой верхний срез и боковые стороны удобно резать обычными ножницами или по линейке, а нижние скруглённые углы — маникюрными ножницами. Вылет под обрез (1.5 мм) продлевает рисунок за линию реза, исключая белые края.',
  },
];

export function CuttingGuideView({
  geometry,
  onBackToEditor,
  onGoToA4,
  onExportPdf,
}: CuttingGuideViewProps) {
  return (
    <section
      aria-label="Инструкция по печати и вырезу подкладки"
      className="flex-1 min-w-0 min-h-0 overflow-y-auto bg-[#F7F7F5]"
    >
      <div className="max-w-3xl mx-auto px-6 py-8 sm:py-10">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-zinc-200">
          <div>
            <p className="text-xs font-mono text-zinc-500 tabular-nums">
              iPhone 17 Pro · Корпус 71.9 × 150.0 мм · Текущий вырез{' '}
              {geometry.cutRect.width.toFixed(1)} × {geometry.cutRect.height.toFixed(1)} мм
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Как идеально напечатать и вырезать подкладку
            </h1>
          </div>
          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>В редактор</span>
          </button>
        </div>

        <ol className="mt-8 space-y-6">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="grid grid-cols-1 sm:grid-cols-[48px_1fr] gap-2 sm:gap-5 pb-6 border-b border-zinc-200/80 last:border-b-0"
            >
              <span className="font-mono text-sm font-semibold text-[#D9481E] tabular-nums pt-0.5">
                {step.num}.
              </span>
              <div>
                <h2 className="text-base font-semibold text-zinc-900">{step.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 p-5 bg-white border border-zinc-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Совет по посадке в прозрачный силиконовый чехол
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600">
              Если ваш чехол имеет утолщённые внутренние бортики, установите «Допуск чехла» на
              1.0–1.5 мм в разделе «Линии выреза». При печати 2 копий на одном листе A4 у вас сразу
              будет запасной экземпляр.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToA4}
              className="px-3.5 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Открыть лист A4
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D9481E] hover:bg-[#BE3D17] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Скачать PDF</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
