'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { slugify, mediaPath, prepareImageForUpload, STORAGE_CACHE_SECONDS } from '@/lib/media'
import { notifyReindex } from '@/lib/seo-notify'
import { draftDescription } from '@/lib/description-draft'
import { useUnsavedWarning } from '@/lib/use-unsaved-warning'
import type { Category, Color, Collection } from '@/lib/types'
import { DEFAULT_CARE_INSTRUCTIONS } from '@/lib/types'
import { SameSizePrice, CalculadoraPrecio } from '../PriceTools'
import { saveProductCosts, parseNum, DEFAULT_MARGIN_PCT } from '@/lib/product-costs'
import { parseMoneyUYU, confirmacionDePrecios } from '@/lib/parse-money'
import { MoneyInput, MONTO_ILEGIBLE } from '@/components/admin/MoneyInput'
import { EVENTO_PRENDA, tomarLista } from '@/lib/prenda-lista'

interface SizeEntry {
  tempId: string
  size: string
  price_uyu: string
  available: boolean
  sort_order: number
}

interface MediaEntry {
  tempId: string
  url: string
  type: 'image' | 'video'
  alt: string
  position: number
  is_primary: boolean
  uploading?: boolean
  progress?: number
  file?: File
}


export default function NuevoProductoPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [categories, setCategories] = useState<Category[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [collectionId, setCollectionId] = useState('')
  const [colors, setColors] = useState<Color[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [dragOver, setDragOver] = useState(false)
  // Si el producto llegó a crearse pero falló un paso posterior (fotos,
  // talles), el formulario NO puede volver a insertarlo: el segundo intento
  // chocaba contra el slug único y devolvía un error de base incomprensible,
  // con un producto a medio crear ya en el catálogo.
  const [createdId, setCreatedId] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugManual, setSlugManual] = useState(false)
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [badge, setBadge] = useState('')
  const [status, setStatus] = useState<'draft' | 'active' | 'soldout'>('draft')
  const [basePriceUyu, setBasePriceUyu] = useState('')
  const [discountPercent, setDiscountPercent] = useState('')
  const [discountActive, setDiscountActive] = useState(false)
  const [leadTimeMin, setLeadTimeMin] = useState('2')
  const [leadTimeMax, setLeadTimeMax] = useState('3')
  const [material, setMaterial] = useState('')
  // Precargado con el texto estándar del catálogo en vez de vacío: cuando el
  // campo arrancaba en blanco, cada producto nuevo se escribía a mano y el
  // texto se iba desviando. El 04/09/2026 había tres versiones conviviendo, y
  // dos decían "agua tibia" contra el resto que decía "agua fría" (el correcto:
  // el salto de temperatura es lo que apelmaza la fibra). Se puede editar
  // igual para una pieza que necesite algo distinto.
  const [careInstructions, setCareInstructions] = useState(DEFAULT_CARE_INSTRUCTIONS)
  const [isCustomOnly, setIsCustomOnly] = useState(false)
  // Calculadora: horas y materiales van a product_costs (privada); las horas,
  // si se marca, también a products.knit_hours para mostrarlas en la ficha.
  const [hoursInput, setHoursInput] = useState('')
  const [materialsInput, setMaterialsInput] = useState('')
  const [marginInput, setMarginInput] = useState(String(DEFAULT_MARGIN_PCT))
  const [showHours, setShowHours] = useState(false)

  // Media
  const [mediaEntries, setMediaEntries] = useState<MediaEntry[]>([])

  // Sizes
  const [sizes, setSizes] = useState<SizeEntry[]>([])

  // Colors
  const [selectedColors, setSelectedColors] = useState<string[]>([])

  // Drag reorder
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  // Cerrar la pestaña con el formulario a medio llenar (foto subida,
  // descripción escrita) perdía todo sin aviso: mismo mecanismo que en
  // Configuración y en el editor.
  const [savedOk, setSavedOk] = useState(false)
  const hasContent = name.trim() !== '' || description.trim() !== '' || mediaEntries.length > 0 || sizes.length > 0
  useUnsavedWarning(!savedOk && hasContent)

  const leaveForm = () => {
    if (!savedOk && hasContent && !confirm('Tenés un producto a medio cargar. ¿Salir igual y perderlo?')) return
    router.push('/admin/productos')
  }

  const loadFormData = useCallback(async () => {
    const supabase = createClient()
    const [catRes, colRes, collRes] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('colors').select('*').order('sort_order'),
      supabase.from('collections').select('*').order('sort_order'),
    ])
    setCategories((catRes.data ?? []) as Category[])
    setColors((colRes.data ?? []) as Color[])
    if (collRes.data) setCollections(collRes.data as Collection[])
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFormData()
  }, [loadFormData])

  // Auto-slug from name when user hasn't manually overridden the slug.
  useEffect(() => {
    if (!slugManual) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSlug(slugify(name))
    }
  }, [name, slugManual])

  // ---- Media upload ----
  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const supabase = createClient()
    const fileArray = Array.from(files)

    for (const file of fileArray) {
      const isVideo = file.type.startsWith('video/')
      const isImage = file.type.startsWith('image/')
      if (!isVideo && !isImage) continue

      const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`
      // Comprimir ANTES de subir (≤1600px, JPEG) — ver lib/media.ts: el
      // egress de Supabase se paga por byte descargado, y el byte más barato
      // es el que nunca se sube.
      const prepared = isImage
        ? await prepareImageForUpload(file)
        : { blob: file as Blob, ext: (file.name.split('.').pop() || 'mp4').toLowerCase(), contentType: file.type }
      // Nombre descriptivo (ver lib/media.ts): el nombre del producto viaja
      // en el archivo — señal para Google Images. Solo subidas nuevas.
      const filePath = mediaPath('products', name || 'producto', `f.${prepared.ext}`)

      // Add placeholder entry. La posición y "es la principal" se calculan
      // sobre el estado ANTERIOR: con una longitud capturada en el closure,
      // elegir 3 fotos de una marcaba las 3 como principales.
      setMediaEntries(prev => [...prev, {
        tempId,
        url: URL.createObjectURL(file),
        type: isVideo ? 'video' : 'image',
        alt: '',
        position: prev.length,
        is_primary: prev.length === 0,
        uploading: true,
        progress: 0,
        file,
      }])

      // Upload to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, prepared.blob, {
          cacheControl: STORAGE_CACHE_SECONDS,
          contentType: prepared.contentType,
          upsert: false,
        })

      if (uploadError) {
        setMediaEntries(prev => prev.filter(m => m.tempId !== tempId))
        setError(`Error subiendo ${file.name}: ${uploadError.message}`)
        continue
      }

      // Get public URL
      const { data: publicUrlData } = supabase.storage.from('media').getPublicUrl(data.path)

      setMediaEntries(prev =>
        prev.map(m =>
          m.tempId === tempId
            ? { ...m, url: publicUrlData.publicUrl, uploading: false, progress: 100 }
            : m
        )
      )
    }
  }, [name])

  // La ficha que armó el ayudante llega ya escrita. No se guarda nada hasta que ella toca Guardar.
  useEffect(() => {
    if (!categories.length) return
    const poner = () => {
      const p = tomarLista()
      if (!p) return
      setName(p.nombre); setDescription(p.descripcion); setMaterial(p.material); setHoursInput(p.horas); setMaterialsInput(p.gasto)
      setCategoryId(categories.find((c) => c.slug === p.categoria)?.id ?? '')
      if (p.precio) setBasePriceUyu(p.precio)
      if (p.plazo) { setLeadTimeMin(String(p.plazo[0])); setLeadTimeMax(String(p.plazo[1])) }
      if (p.talles.length) setSizes(p.talles.map((size, i) => ({ tempId: `ayudante_${i}`, size, price_uyu: '', available: true, sort_order: i })))
      if (p.foto) uploadFiles([p.foto])
    }
    const ya = setTimeout(poner)
    window.addEventListener(EVENTO_PRENDA, poner)
    return () => { clearTimeout(ya); window.removeEventListener(EVENTO_PRENDA, poner) }
  }, [categories, uploadFiles])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files)
    }
  }, [uploadFiles])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  const removeMedia = (tempId: string) => {
    setMediaEntries(prev => {
      const filtered = prev.filter(m => m.tempId !== tempId)
      // If removed item was primary, make first one primary
      if (filtered.length > 0 && !filtered.some(m => m.is_primary)) {
        filtered[0].is_primary = true
      }
      return filtered
    })
  }

  const setPrimary = (tempId: string) => {
    setMediaEntries(prev =>
      prev.map(m => ({ ...m, is_primary: m.tempId === tempId }))
    )
  }

  // Media drag reorder
  const handleMediaDragStart = (index: number) => {
    setDragIndex(index)
  }

  const handleMediaDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return

    setMediaEntries(prev => {
      const items = [...prev]
      const [dragged] = items.splice(dragIndex, 1)
      items.splice(index, 0, dragged)
      return items.map((m, i) => ({ ...m, position: i }))
    })
    setDragIndex(index)
  }

  const handleMediaDragEnd = () => {
    setDragIndex(null)
  }

  // Ordenar con flechas: el drag and drop nativo no funciona con el dedo en
  // el celular, y es desde ahí que se suben las fotos recién sacadas.
  const moveMedia = (index: number, delta: -1 | 1) => {
    setMediaEntries(prev => {
      const to = index + delta
      if (to < 0 || to >= prev.length) return prev
      const items = [...prev]
      const [moved] = items.splice(index, 1)
      items.splice(to, 0, moved)
      return items.map((m, i) => ({ ...m, position: i }))
    })
  }

  // ---- Sizes ----
  const addSize = () => {
    setSizes(prev => [
      ...prev,
      {
        tempId: `size_${Date.now()}`,
        size: '',
        price_uyu: '',
        available: true,
        sort_order: prev.length,
      },
    ])
  }

  const updateSize = (tempId: string, field: keyof SizeEntry, value: string | boolean | number) => {
    setSizes(prev => prev.map(s => s.tempId === tempId ? { ...s, [field]: value } : s))
  }

  const removeSize = (tempId: string) => {
    setSizes(prev => prev.filter(s => s.tempId !== tempId))
  }

  // ---- Color toggle ----
  const toggleColor = (colorId: string) => {
    setSelectedColors(prev =>
      prev.includes(colorId) ? prev.filter(c => c !== colorId) : [...prev, colorId]
    )
  }

  // ---- Save ----
  const handleSave = async () => {
    if (!name.trim()) {
      setError('El nombre es requerido')
      return
    }
    if (!slug.trim()) {
      setError('El slug es requerido')
      return
    }
    // Precios como los escribe una persona en Uruguay (QA-02): "1.600" son mil
    // seiscientos. Lo que no se entiende frena el alta antes de crear nada.
    const basePrice = parseMoneyUYU(basePriceUyu)
    if (basePriceUyu.trim() && basePrice == null) {
      setError(`Precio base: ${MONTO_ILEGIBLE}.`)
      return
    }
    const namedSizes = sizes.filter((s) => s.size.trim())
    const unreadableSize = namedSizes.find((s) => s.price_uyu.trim() && parseMoneyUYU(s.price_uyu) == null)
    if (unreadableSize) {
      setError(`Talle ${unreadableSize.size.trim()}: ${MONTO_ILEGIBLE}.`)
      return
    }
    if (!isCustomOnly && basePrice == null && namedSizes.every((s) => parseMoneyUYU(s.price_uyu) == null)) {
      setError('Ingresá un precio base o un precio en al menos un talle.')
      return
    }
    // Chequeos que antes cortaban DESPUÉS de crear el producto: la prenda
    // quedaba creada y a medias, y volver a tocar Guardar chocaba con el slug.
    const stillUploading = mediaEntries.filter((m) => m.uploading)
    if (stillUploading.length > 0) {
      setError(`Esperá a que terminen de subirse ${stillUploading.length} foto(s) y guardá de nuevo.`)
      return
    }
    // product_sizes tiene UNIQUE(product_id, size).
    const sizeNames = sizes.map((s) => s.size.trim().toLowerCase()).filter(Boolean)
    const duplicated = sizeNames.find((s, i) => sizeNames.indexOf(s) !== i)
    if (duplicated) {
      setError(`El talle "${duplicated}" está repetido. Dejá uno solo de cada talle.`)
      return
    }
    if (createdId) {
      // El producto ya existe de un intento anterior: terminarlo se hace en
      // el editor, no re-insertando.
      router.push(`/admin/productos/${createdId}`)
      return
    }
    // Una prenda nueva a menos de UYU 100 casi siempre es un tipeo ("2" por
    // "2000"): se pregunta una vez antes de crearla.
    const pregunta = confirmacionDePrecios([
      { etiqueta: 'precio base', antes: null, despues: basePrice },
      ...namedSizes.map((s) => ({ etiqueta: `talle ${s.size.trim()}`, antes: null, despues: parseMoneyUYU(s.price_uyu) })),
    ])
    if (pregunta && !confirm(pregunta)) return

    setSaving(true)
    setError('')

    try {
      const supabase = createClient()

      // Ver nota equivalente en admin/productos/[id]/page.tsx: "activa" solo
      // puede guardarse si hay un % real, para no crear el mismo dato
      // fantasma que encontró la auditoría 03/09/2026.
      const resolvedDiscountPercent = Math.max(0, Math.min(90, parseInt(discountPercent) || 0))
      const resolvedDiscountActive = discountActive && resolvedDiscountPercent > 0

      // Create product
      const { data: product, error: productError } = await supabase
        .from('products')
        .insert({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          category_id: categoryId || null,
          collection_id: collectionId || null,
          badge: badge.trim() || null,
          status,
          base_price_uyu: basePrice,
          discount_percent: resolvedDiscountPercent,
          discount_active: resolvedDiscountActive,
          // parseInt(x) || N pisaba un 0 real (falsy) con el default — un
          // problema concreto para marcar "disponible ahora, sin espera".
          lead_time_weeks_min: Number.isNaN(parseInt(leadTimeMin)) ? 2 : Math.max(0, parseInt(leadTimeMin)),
          lead_time_weeks_max: Number.isNaN(parseInt(leadTimeMax)) ? 3 : Math.max(0, parseInt(leadTimeMax)),
          material: material.trim() || null,
          care_instructions: careInstructions.trim() || null,
          is_custom_only: isCustomOnly,
          sort_order: 0,
        })
        .select()
        .single()

      if (productError) throw productError
      setCreatedId(product.id as string)

      // Insert media — fail loudly if it doesn't work, otherwise the owner
      // thinks photos are saved and the product page renders blank.
      if (mediaEntries.length > 0) {
        const mediaInserts = mediaEntries
          .filter((m) => !m.uploading && m.url && !m.url.startsWith('blob:'))
          .map((m, i) => ({
            product_id: product.id,
            url: m.url,
            type: m.type,
            alt: m.alt || null,
            position: i,
            is_primary: m.is_primary,
          }))

        if (mediaInserts.length > 0) {
          const { error: mediaError } = await supabase.from('product_media').insert(mediaInserts)
          if (mediaError) {
            throw new Error(`No se guardaron las fotos: ${mediaError.message}. Probá de nuevo; si sigue, avisale a SIAR.`)
          }
        }
      }

      // Insert sizes
      if (namedSizes.length > 0) {
        const sizeInserts = namedSizes.map((s, i) => ({
          product_id: product.id,
          size: s.size.trim(),
          price_uyu: parseMoneyUYU(s.price_uyu),
          available: s.available,
          sort_order: i,
        }))
        const { error: sizeError } = await supabase.from('product_sizes').insert(sizeInserts)
        if (sizeError) throw new Error(`No se guardaron los talles: ${sizeError.message}`)
      }

      // Insert colors
      if (selectedColors.length > 0) {
        const colorInserts = selectedColors.map((colorId) => ({
          product_id: product.id,
          color_id: colorId,
        }))
        const { error: colorError } = await supabase.from('product_colors').insert(colorInserts)
        if (colorError) throw new Error(`No se guardaron los colores: ${colorError.message}`)
      }

      // Horas, materiales y margen: no cortan el alta (el producto ya está
      // creado y completo); si falta una tabla o columna se avisa qué SQL correr.
      const warnings: string[] = []
      const hoursNum = parseNum(hoursInput)
      const hoursVal = hoursNum != null && hoursNum > 0 ? Math.round(hoursNum * 10) / 10 : null
      const costWarning = await saveProductCosts(supabase, product.id as string, { hours: hoursInput, materials: materialsInput, margin: marginInput })
      if (costWarning) warnings.push(costWarning)
      if (showHours && hoursVal != null) {
        const { error: knitError } = await supabase.from('products').update({ knit_hours: hoursVal }).eq('id', product.id)
        if (knitError) warnings.push('las horas no se muestran en la ficha todavía.')
      }

      // Producto nuevo y visible → invalida el caché de esas páginas (si no,
      // hasta 1h de desfasaje) y avisale a Bing/Yandex ya mismo en vez de
      // esperar a que vuelvan a rastrear el sitemap por su cuenta.
      if (status === 'active') notifyReindex([`/tienda/${slug.trim()}`, '/tienda', '/'])

      setSavedOk(true)
      setToast(warnings.length > 0
        ? `Producto creado. Ojo: ${warnings.join(' ')}`
        : 'Producto creado exitosamente')
      setTimeout(() => {
        router.push('/admin/productos')
      }, warnings.length > 0 ? 5000 : 1000)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error al crear el producto'
      setError(message)
      setSaving(false)
    }
  }

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Nuevo producto</h2>
          <p>Completá los datos del producto.</p>
        </div>
        <div className="admin-actions admin-actions-desktop">
          <button
            className="admin-btn admin-btn-secondary"
            onClick={leaveForm}
          >
            Cancelar
          </button>
          <button
            className="admin-btn admin-btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Guardando...' : createdId ? 'Terminar en el editor' : 'Guardar producto'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#ffebee', color: '#c62828', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
          {error}
          {createdId && (
            <div style={{ marginTop: 8 }}>
              La prenda <strong>sí</strong> quedó creada. Terminá de cargarla desde su editor para no crearla dos veces.{' '}
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                style={{ marginLeft: 6 }}
                onClick={() => router.push(`/admin/productos/${createdId}`)}
              >
                Abrir el producto creado
              </button>
            </div>
          )}
        </div>
      )}

      <div className="admin-form-split" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left column — main fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Basic info */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Información básica</h3>
            <div className="admin-form-grid">
              <div className="admin-field">
                <label>Nombre *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Top Margarita"
                />
              </div>
              <div className="admin-field">
                <label>Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => { setSlug(e.target.value); setSlugManual(true) }}
                  placeholder="top-margarita"
                />
                <span className="field-hint">Se genera automáticamente del nombre</span>
              </div>
              <div className="admin-field full-width">
                <label>Descripción</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describí el producto..."
                />
                {/* Borrador honesto (lib/description-draft.ts): solo datos
                    reales del producto, nunca materiales ni medidas inventadas.
                    Solo con el campo vacío — no pisa texto escrito. */}
                {!description.trim() && name.trim() !== '' && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: 6 }}
                    onClick={() => setDescription(draftDescription({
                      name,
                      categorySlug: categories.find((c) => c.id === categoryId)?.slug ?? null,
                      hasSizes: sizes.length > 0,
                      hasColors: selectedColors.length > 0,
                      isCustomOnly,
                    }))}
                  >
                    ✨ Generar borrador para editar
                  </button>
                )}
                <span className="field-hint">
                  La receta que vende: qué lana es, medidas reales, cómo calza, horas de tejido y con qué combina.
                  Sin este texto la ficha no convence, no aparece en Google y no la citan las IA.
                </span>
              </div>
            </div>
          </div>

          {/* Media */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Fotos y videos</h3>

            <div
              className={`admin-dropzone ${dragOver ? 'dragover' : ''}`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <svg fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
              </svg>
              <p>Arrastrá varias fotos aquí o hacé clic para elegirlas</p>
              <div className="dropzone-hint">Podés subir varias a la vez · Ordenalas arrastrando o con las flechas ◀ ▶ · La primera es la principal</div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              style={{ display: 'none' }}
              onChange={(e) => e.target.files && uploadFiles(e.target.files)}
            />

            {mediaEntries.length > 0 && (
              <div className="admin-media-grid">
                {mediaEntries.map((media, index) => (
                  <div
                    key={media.tempId}
                    className={`admin-media-item ${media.is_primary ? 'primary' : ''} ${dragIndex === index ? 'dragging' : ''}`}
                    draggable
                    onDragStart={() => handleMediaDragStart(index)}
                    onDragOver={(e) => handleMediaDragOver(e, index)}
                    onDragEnd={handleMediaDragEnd}
                  >
                    {media.is_primary && <span className="primary-badge">Principal</span>}

                    {media.type === 'video' ? (
                      <>
                        <video src={media.url} muted />
                        <div className="video-icon">
                          <svg fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={media.url} alt={media.alt || 'Product media'} />
                    )}

                    {media.uploading && (
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0.25rem' }}>
                        <div className="upload-progress-bar">
                          <div className="upload-progress-bar-fill" style={{ width: '60%' }} />
                        </div>
                      </div>
                    )}

                    <div className="media-overlay">
                      {!media.is_primary && (
                        <button onClick={() => setPrimary(media.tempId)}>★ Principal</button>
                      )}
                      <span style={{ display: 'inline-flex', gap: 4 }}>
                        <button type="button" onClick={() => moveMedia(index, -1)} disabled={index === 0} aria-label="Mover antes">◀</button>
                        <button type="button" onClick={() => moveMedia(index, 1)} disabled={index === mediaEntries.length - 1} aria-label="Mover después">▶</button>
                      </span>
                      <button className="danger" onClick={() => removeMedia(media.tempId)} aria-label="Quitar">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sizes */}
          <div className="admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>Talles</h3>
              <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addSize}>
                + Agregar talla
              </button>
            </div>

            {sizes.length === 0 ? (
              <p style={{ color: '#8C8285', fontSize: '0.85rem' }}>
                Sin tallas definidas. El producto usará el precio base.
              </p>
            ) : (
              <div className="admin-sizes-list">
                {sizes.length > 1 && (
                  <SameSizePrice
                    basePrice={basePriceUyu}
                    onApply={(p) => setSizes((prev) => prev.map((s) => ({ ...s, price_uyu: p })))}
                    onUseBase={() => setSizes((prev) => prev.map((s) => ({ ...s, price_uyu: '' })))}
                  />
                )}
                {sizes.map((s) => (
                  <div key={s.tempId} className="admin-size-row">
                    {/* 40: el mismo tope que acepta el carrito (/api/cart). */}
                    <input
                      type="text"
                      placeholder="Talla (ej: S)"
                      value={s.size}
                      onChange={(e) => updateSize(s.tempId, 'size', e.target.value)}
                      maxLength={40}
                      aria-label="Nombre del talle"
                      style={{ width: 80 }}
                    />
                    <MoneyInput
                      id={`size-price-${s.tempId}`}
                      value={s.price_uyu}
                      onChange={(v) => updateSize(s.tempId, 'price_uyu', v)}
                      placeholder="Precio (opcional)"
                      ariaLabel={`Precio del talle ${s.size.trim() || 'nuevo'} (vacío = precio base)`}
                      inputStyle={{ width: 130 }}
                    />
                    <label className="size-available">
                      <input
                        type="checkbox"
                        checked={s.available}
                        onChange={(e) => updateSize(s.tempId, 'available', e.target.checked)}
                      />
                      Disponible
                    </label>
                    <button className="admin-btn-icon danger" onClick={() => removeSize(s.tempId)}>
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Calculadora de precio + horas de tejido de la ficha */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem', fontWeight: 500 }}>Calculadora y horas de tejido</h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#8C8285' }}>
              Con las horas y los materiales de esta prenda calcula un precio que paga tu trabajo.
            </p>
            <CalculadoraPrecio
              hours={hoursInput}
              setHours={setHoursInput}
              materials={materialsInput}
              setMaterials={setMaterialsInput}
              showHours={showHours}
              setShowHours={setShowHours}
              margin={marginInput}
              setMargin={setMarginInput}
              currentPrice={parseMoneyUYU(basePriceUyu)}
              hasSizes={sizes.length > 0}
              onUseBase={(p) => setBasePriceUyu(String(p))}
              onUseAllSizes={(p) => setSizes((prev) => prev.map((s) => ({ ...s, price_uyu: String(p) })))}
            />
          </div>
        </div>

        {/* Right column — sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Status */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Estado</h3>
            <div className="admin-toggle-group">
              {(['draft', 'active', 'soldout'] as const).map((s) => (
                <button
                  key={s}
                  className={`admin-toggle-option ${status === s ? 'selected' : ''}`}
                  onClick={() => setStatus(s)}
                >
                  {s === 'draft' && 'Borrador'}
                  {s === 'active' && 'Activo'}
                  {s === 'soldout' && 'Agotado'}
                </button>
              ))}
            </div>
          </div>

          {/* Pricing */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Precio</h3>
            <div className="admin-field">
              <MoneyInput
                id="nuevo-base-price"
                label="Precio base (UYU)"
                value={basePriceUyu}
                onChange={setBasePriceUyu}
                placeholder="2500"
              />
            </div>
            <div className="admin-field" style={{ marginTop: '1rem' }}>
              <label>Descuento (%)</label>
              <input
                type="number"
                min={0}
                max={90}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="0"
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.6rem', fontSize: '0.85rem', color: '#4A4143', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={discountActive}
                  onChange={(e) => setDiscountActive(e.target.checked)}
                />
                Descuento activo
              </label>
              <span className="field-hint">Mostrará el precio tachado y un porcentaje en la tienda.</span>
            </div>
          </div>

          {/* Category */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Categoría</h3>
            <div className="admin-field">
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Sin categoría</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            {collections.length > 0 && (
              <div className="admin-field" style={{ marginTop: 12 }}>
                <label>Colección</label>
                <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
                  <option value="">Sin colección</option>
                  {collections.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {(() => {
                  // Las prendas siguen a su colección (dropVisibility): activa
                  // pero oculta hasta que se abra el drop.
                  const c = collections.find((x) => x.id === collectionId)
                  if (!c || (c.published && !c.unlisted)) return null
                  return (
                    <p style={{ fontSize: '0.78rem', color: '#8C8285', margin: '6px 0 0', lineHeight: 1.5 }}>
                      {c.published
                        ? 'Esta colección está en acceso VIP: la prenda se ve solo con el link, no en la tienda.'
                        : 'Esta colección todavía no se lanzó: aunque la prenda esté activa, no se ve en el sitio hasta que publiques la colección.'}
                    </p>
                  )
                })()}
              </div>
            )}
          </div>

          {/* Badge */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Etiqueta sobre la foto</h3>
            <div className="admin-field">
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Ej. Nuevo, Recomiendo"
              />
            </div>
          </div>

          {/* Colors */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Colores disponibles</h3>
            {colors.length === 0 ? (
              <p style={{ color: '#8C8285', fontSize: '0.85rem' }}>No hay colores definidos aún.</p>
            ) : (
              <div className="admin-color-list">
                {colors.map(color => (
                  <button
                    key={color.id}
                    className={`admin-color-chip ${selectedColors.includes(color.id) ? 'selected' : ''}`}
                    onClick={() => toggleColor(color.id)}
                  >
                    <span className="chip-swatch" style={{ backgroundColor: color.hex }} />
                    {color.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lead time / Material */}
          <div className="admin-card">
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 500 }}>Detalles</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Mismo atajo que en el editor: es el MISMO dato que "Tiempo
                  mín = 0", con el nombre de la sección de la tienda. */}
              <label style={{
                display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer',
                background: leadTimeMin === '0' ? 'rgba(143,59,83,0.06)' : '#FAF7F5',
                border: `1px solid ${leadTimeMin === '0' ? 'rgba(143,59,83,0.3)' : '#E8E0DC'}`,
                borderRadius: 10, padding: '12px 14px',
              }}>
                <input
                  type="checkbox"
                  checked={leadTimeMin === '0'}
                  onChange={(e) => setLeadTimeMin(e.target.checked ? '0' : '2')}
                  style={{ accentColor: '#8F3B53', width: 18, height: 18, marginTop: 1 }}
                />
                <span>
                  <strong style={{ fontWeight: 500 }}>En stock: se envía sin espera</strong>
                  <span style={{ display: 'block', fontSize: '0.82rem', color: '#8C8285', marginTop: 2 }}>
                    Ya está tejida. Aparece en la sección <em>En stock</em> de la tienda.
                  </span>
                </span>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div className="admin-field" style={{ flex: 1 }}>
                  <label>Tiempo mín (sem.)</label>
                  <input
                    type="number"
                    min={0}
                    value={leadTimeMin}
                    onChange={(e) => setLeadTimeMin(e.target.value)}
                  />
                  <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#8C8285' }}>0 = lo mismo que marcar &quot;En stock&quot; arriba.</p>
                </div>
                <div className="admin-field" style={{ flex: 1 }}>
                  <label>Tiempo máx (sem.)</label>
                  <input
                    type="number"
                    min={0}
                    value={leadTimeMax}
                    onChange={(e) => setLeadTimeMax(e.target.value)}
                  />
                </div>
              </div>
              <div className="admin-field">
                <label>Material</label>
                <input
                  type="text"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="Ej: Algodón 100%"
                />
              </div>
              <div className="admin-field">
                <label>Instrucciones de cuidado</label>
                <textarea
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  placeholder="Ej: Lavar a mano con agua fría"
                  style={{ minHeight: 60 }}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#4A4143', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isCustomOnly}
                  onChange={(e) => setIsCustomOnly(e.target.checked)}
                />
                Solo a pedido (encargo)
              </label>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="admin-toast success">{toast}</div>
      )}

      {/* Sticky save bar — mobile-only */}
      <div className="admin-mobile-save-bar">
        <button
          className="admin-btn admin-btn-secondary"
          onClick={leaveForm}
        >
          Cancelar
        </button>
        <button
          className="admin-btn admin-btn-primary"
          onClick={handleSave}
          disabled={saving}
          style={{ flex: 1 }}
        >
          {saving ? 'Guardando...' : createdId ? 'Terminar en el editor' : 'Guardar'}
        </button>
      </div>
    </>
  )
}
