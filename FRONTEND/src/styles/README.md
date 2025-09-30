# Sistema de Diseño Rosen Unificado

## Descripción
Este documento describe el sistema de diseño unificado para la aplicación GENHORA, basado en la identidad visual de Rosen.

## Estructura de Archivos

### `index.css`
Archivo principal que contiene todo el sistema de diseño unificado:
- Variables CSS globales
- Tipografía
- Componentes base (tarjetas, botones, inputs, tablas, badges)
- Estados y alertas
- Utilidades

### `rosen-theme.css`
Configuraciones específicas para:
- Gráficos Recharts
- Modales
- Paginación
- Filtros

## Paleta de Colores Rosen Profesional

### Colores Base Corporativos
Inspirados en la industria maderera y la elegancia corporativa:

- `--rosen-charcoal`: #2C3E50 (Azul carbón profundo - principal)
- `--rosen-slate`: #34495E (Pizarra - secundario)
- `--rosen-steel`: #5D6D7E (Acero - terciario)
- `--rosen-silver`: #85929E (Plata - cuaternario)
- `--rosen-pearl`: #D5DBDB (Perla - suave)
- `--rosen-mist`: #EBF5FB (Niebla - muy suave)
- `--rosen-snow`: #F8F9FA (Nieve - fondo)
- `--rosen-white`: #FFFFFF

### Colores Funcionales Mate y Sofisticados
- `--rosen-forest`: #27AE60 (Verde bosque - éxito/temprano)
- `--rosen-amber`: #F39C12 (Ámbar - advertencia)
- `--rosen-crimson`: #E74C3C (Carmesí - error/tarde)
- `--rosen-sapphire`: #3498DB (Zafiro - información/puntual)
- `--rosen-amethyst`: #9B59B6 (Amatista - especial/extra)
- `--rosen-copper`: #D68910 (Cobre - acento cálido)

### Variaciones de Intensidad
Cada color funcional tiene variaciones light y dark para mayor versatilidad:
- `--rosen-forest-light`: #58D68D / `--rosen-forest-dark`: #1E8449
- `--rosen-amber-light`: #F8C471 / `--rosen-amber-dark`: #B7950B
- `--rosen-crimson-light`: #F1948A / `--rosen-crimson-dark`: #C0392B
- `--rosen-sapphire-light`: #85C1E9 / `--rosen-sapphire-dark`: #2874A6
- `--rosen-amethyst-light`: #BB8FCE / `--rosen-amethyst-dark`: #7D3C98

## Tipografía

### Fuentes
- **Principal**: Inter (300, 400, 500, 600, 700)
- **Secundaria**: Montserrat (400, 700)

### Clases de Título
- `.rosen-title-1`: 60px, weight 300
- `.rosen-title-2`: 48px, weight 300
- `.rosen-title-3`: 36px, weight 300
- `.rosen-title-4`: 24px, weight 300
- `.rosen-title-5`: 18px, weight 300

### Modificadores
- `.rosen-medium`: font-weight 500
- `.rosen-discount`: Montserrat
- `.rosen-discount-bold`: Montserrat bold

## Componentes

### Tarjetas
```css
.card-rosen
```
- Fondo blanco
- Bordes redondeados
- Sombra sutil
- Efecto hover

### Botones
```css
.btn-rosen-primary    /* Azul principal */
.btn-rosen-secondary  /* Blanco con borde */
```

### Inputs y Formularios
```css
.input-rosen
.select-rosen
```

### Badges
```css
.badge-rosen-success   /* Verde */
.badge-rosen-error     /* Rojo */
.badge-rosen-warning   /* Naranja */
.badge-rosen-info      /* Azul */
.badge-rosen-purple    /* Morado */
.badge-rosen-gray      /* Gris */
```

### Tablas
```css
.table-rosen
```
- Header con fondo gris claro
- Filas alternadas
- Efecto hover
- Bordes sutiles

### Estados
```css
.success-rosen
.warning-rosen
.error-rosen
.info-rosen
```

## Uso Recomendado

### Para Modales
```jsx
<div className="modal-rosen">
  <div className="modal-rosen-header">
    <h2 className="rosen-title-4 text-white">Título</h2>
  </div>
  <div className="p-6">
    <div className="card-rosen p-4">
      <table className="table-rosen">
        {/* contenido */}
      </table>
    </div>
  </div>
</div>
```

### Para Badges de Estado
```jsx
<span className="badge-rosen-success">Temprano</span>
<span className="badge-rosen-error">Tarde</span>
<span className="badge-rosen-info">Puntual</span>
```

### Para Botones
```jsx
<button className="btn-rosen-primary">Acción Principal</button>
<button className="btn-rosen-secondary">Acción Secundaria</button>
```

## Filosofía de Diseño

### Inspiración Rosen
La nueva paleta está inspirada en:
- **Industria Maderera**: Colores naturales y terrosos que reflejan la conexión con la madera
- **Elegancia Corporativa**: Tonos sofisticados y profesionales
- **Durabilidad**: Colores atemporales que no pasan de moda
- **Confianza**: Paleta que transmite solidez y profesionalismo

### Características de la Paleta
- **Colores Mate**: Sin saturación excesiva, más elegantes y profesionales
- **Gradientes Sutiles**: Transiciones suaves que agregan profundidad sin ser llamativas
- **Contraste Optimizado**: Cumple con estándares de accesibilidad WCAG
- **Versatilidad**: Funciona tanto en fondos claros como oscuros

## Beneficios del Sistema Unificado

1. **Consistencia Visual**: Todos los componentes siguen el mismo patrón visual profesional
2. **Identidad de Marca**: Refleja adecuadamente los valores de Rosen
3. **Mantenibilidad**: Un solo lugar para cambios de diseño
4. **Performance**: Menos CSS duplicado y optimizado
5. **Escalabilidad**: Fácil agregar nuevos componentes
6. **Accesibilidad**: Colores y contrastes optimizados según WCAG
7. **Profesionalismo**: Paleta sofisticada y madura

## Migración

Para migrar componentes existentes:

1. Reemplazar clases custom por clases del sistema
2. Usar variables CSS en lugar de valores hardcoded
3. Aplicar la estructura de componentes unificada
4. Verificar que los colores y espaciados sean consistentes

## Notas Importantes

- Todas las transiciones usan `var(--transition-fast)` o `var(--transition-normal)`
- Los colores de gráficos están optimizados para Recharts
- Las sombras siguen una escala consistente
- La tipografía prioriza legibilidad y jerarquía visual
