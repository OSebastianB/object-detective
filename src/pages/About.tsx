import { ClassCatalog } from '../components/About/ClassCatalog.tsx'
import { PipelineDiagram } from '../components/About/PipelineDiagram.tsx'
import { Card } from '../components/ui/Card.tsx'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'

const SECTIONS = [
  {
    id: 'computer-vision',
    title: 'Computer vision',
    body: 'Computer vision lets software interpret pixels the way people use sight. This app turns live camera frames into labels for everyday objects without sending those frames to a server.',
  },
  {
    id: 'object-detection',
    title: 'Object detection',
    body: 'Unlike image classification (one label for the whole frame), object detection finds zero or more objects and where they are. Each result is a class name, a confidence score, and a bounding box in video coordinates.',
  },
  {
    id: 'bounding-box',
    title: 'Bounding box',
    body: 'A bounding box is an axis-aligned rectangle around a detected object. The overlay draws it on a canvas that matches the video resolution and object-fit, so boxes stay aligned in portrait, landscape, and mirrored front camera.',
  },
  {
    id: 'model',
    title: 'Pretrained model',
    body: 'Detection uses COCO-SSD with the SSDLite MobileNet v2 backbone, trained on the COCO dataset. Weights download once from Google Cloud Storage (or an optional self-hosted VITE_MODEL_URL). Inference runs in the browser with TensorFlow.js (WebGL, with CPU fallback).',
  },
  {
    id: 'camera',
    title: 'Camera access',
    body: 'The camera stays off until you press Start. The browser then asks for permission via getUserMedia. You can deny access, switch cameras after permission, and stop the stream anytime. On a hidden tab or locked screen the app releases the camera; start again when you return.',
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: 'Video frames never leave the device for detection. Snapshots are created only when you capture them, and only you download or share them. There is no login, analytics, or personal-data collection. History and settings stay in LocalStorage on this browser.',
  },
  {
    id: 'limits',
    title: 'Limitations',
    body: 'Only the 80 COCO categories below are recognized. Lighting, distance, object size, and occlusion affect results. The model can mislabel objects. Confidence is a model score, not a guarantee of truth—treat detections as helpful hints, not authoritative facts.',
  },
] as const

export function AboutPage() {
  const { settings } = useLocalStorage()

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6">
      <header className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight">About & Technology</h1>
        <p className="text-sm text-muted">
          How Object Detective recognizes objects on-device, what the pipeline does, and where the
          limits are.
        </p>
      </header>

      <section className="flex flex-col gap-3" aria-labelledby="about-pipeline">
        <h2 id="about-pipeline" className="text-lg font-medium tracking-tight">
          Detection pipeline
        </h2>
        <PipelineDiagram />
      </section>

      <section className="grid gap-3" aria-labelledby="about-topics">
        <h2 id="about-topics" className="text-lg font-medium tracking-tight">
          Concepts
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {SECTIONS.map((section) => (
            <Card key={section.id}>
              <article className="flex flex-col gap-2" aria-labelledby={`about-${section.id}`}>
                <h3 id={`about-${section.id}`} className="font-medium">
                  {section.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted">{section.body}</p>
              </article>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="about-classes">
        <h2 id="about-classes" className="text-lg font-medium tracking-tight">
          Supported classes
        </h2>
        <ClassCatalog lang={settings.lang} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="about-multimedia">
        <h2 id="about-multimedia" className="text-lg font-medium tracking-tight">
          Multimedia elements
        </h2>
        <Card>
          <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
            <li>
              <span className="font-medium text-foreground">Video</span> — live camera feed
            </li>
            <li>
              <span className="font-medium text-foreground">Image</span> — snapshot PNG & illustrations
            </li>
            <li>
              <span className="font-medium text-foreground">Graphics</span> — bounding boxes & overlay
            </li>
            <li>
              <span className="font-medium text-foreground">Animation</span> — scan line, transitions,
              success
            </li>
            <li>
              <span className="font-medium text-foreground">Audio</span> — object narration
            </li>
            <li>
              <span className="font-medium text-foreground">Interactivity</span> — scanner, filters,
              Find It!
            </li>
            <li>
              <span className="font-medium text-foreground">AI</span> — realtime pretrained detection
            </li>
          </ul>
        </Card>
      </section>
    </main>
  )
}
