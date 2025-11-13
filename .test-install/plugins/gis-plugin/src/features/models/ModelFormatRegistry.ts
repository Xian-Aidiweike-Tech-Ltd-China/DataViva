export interface ModelFormatInfo {
  extension: string;
  name: string;
  description: string;
  loader: 'cesium' | 'threejs' | 'both';
  mimeType?: string;
  category: 'geometry' | 'animation' | 'compressed' | 'legacy' | 'specialized';
  features: string[];
}

export class ModelFormatRegistry {
  private static formats: Map<string, ModelFormatInfo> = new Map();

  static {
    this.initializeFormats();
  }

  private static initializeFormats(): void {
    // Cesium-supported formats
    this.registerFormat({
      extension: 'gltf',
      name: 'glTF',
      description: 'GL Transmission Format (JSON)',
      loader: 'cesium',
      mimeType: 'model/gltf+json',
      category: 'geometry',
      features: ['materials', 'animations', 'textures', 'compression']
    });

    this.registerFormat({
      extension: 'glb',
      name: 'GLB',
      description: 'GL Transmission Format (Binary)',
      loader: 'cesium',
      mimeType: 'model/gltf-binary',
      category: 'geometry',
      features: ['materials', 'animations', 'textures', 'compression', 'binary']
    });

    // Three.js-supported formats
    this.registerFormat({
      extension: 'obj',
      name: 'Wavefront OBJ',
      description: 'Simple 3D geometry format',
      loader: 'threejs',
      mimeType: 'application/x-tgif',
      category: 'geometry',
      features: ['geometry', 'materials', 'textures']
    });

    this.registerFormat({
      extension: 'stl',
      name: 'STL',
      description: 'Stereolithography format',
      loader: 'threejs',
      mimeType: 'application/sla',
      category: 'geometry',
      features: ['geometry', '3d-printing']
    });

    this.registerFormat({
      extension: 'fbx',
      name: 'Autodesk FBX',
      description: 'Autodesk Filmbox format',
      loader: 'threejs',
      mimeType: 'application/octet-stream',
      category: 'animation',
      features: ['geometry', 'materials', 'animations', 'skeletons', 'cameras', 'lights']
    });

    this.registerFormat({
      extension: 'dae',
      name: 'COLLADA',
      description: 'COLLAborative Design Activity',
      loader: 'threejs',
      mimeType: 'model/vnd.collada+xml',
      category: 'geometry',
      features: ['geometry', 'materials', 'animations', 'physics']
    });

    this.registerFormat({
      extension: 'ply',
      name: 'PLY',
      description: 'Polygon File Format',
      loader: 'threejs',
      mimeType: 'application/ply',
      category: 'geometry',
      features: ['geometry', 'colors', 'normals']
    });

    this.registerFormat({
      extension: '3ds',
      name: '3D Studio',
      description: 'Autodesk 3D Studio format',
      loader: 'threejs',
      mimeType: 'application/x-3ds',
      category: 'legacy',
      features: ['geometry', 'materials', 'animations']
    });

    this.registerFormat({
      extension: 'awd',
      name: 'Away3D',
      description: 'Away3D format',
      loader: 'threejs',
      mimeType: 'application/awd',
      category: 'specialized',
      features: ['geometry', 'materials', 'animations', 'compression']
    });

    this.registerFormat({
      extension: 'bvh',
      name: 'BVH',
      description: 'Biovision Hierarchy (motion capture)',
      loader: 'threejs',
      mimeType: 'application/bvh',
      category: 'animation',
      features: ['skeletons', 'animations', 'motion-capture']
    });

    this.registerFormat({
      extension: 'gcode',
      name: 'G-Code',
      description: '3D printing instructions',
      loader: 'threejs',
      mimeType: 'text/x-gcode',
      category: 'specialized',
      features: ['3d-printing', 'toolpaths']
    });

    this.registerFormat({
      extension: 'md2',
      name: 'MD2',
      description: 'Quake 2 model format',
      loader: 'threejs',
      mimeType: 'application/x-md2',
      category: 'legacy',
      features: ['geometry', 'animations', 'games']
    });

    this.registerFormat({
      extension: 'pmd',
      name: 'PMD',
      description: 'MikuMikuDance model format',
      loader: 'threejs',
      mimeType: 'application/x-pmd',
      category: 'specialized',
      features: ['geometry', 'materials', 'animations', 'morphing']
    });

    this.registerFormat({
      extension: 'pmx',
      name: 'PMX',
      description: 'MikuMikuDance extended model format',
      loader: 'threejs',
      mimeType: 'application/x-pmx',
      category: 'specialized',
      features: ['geometry', 'materials', 'animations', 'morphing', 'physics']
    });

    this.registerFormat({
      extension: 'pdb',
      name: 'PDB',
      description: 'Protein Data Bank format',
      loader: 'threejs',
      mimeType: 'chemical/x-pdb',
      category: 'specialized',
      features: ['molecular', 'atoms', 'bonds']
    });

    this.registerFormat({
      extension: 'prwm',
      name: 'PRWM',
      description: 'Progressive Web Mesh format',
      loader: 'threejs',
      mimeType: 'application/prwm',
      category: 'compressed',
      features: ['geometry', 'compression', 'progressive']
    });

    this.registerFormat({
      extension: 'sea',
      name: 'SEA3D',
      description: 'SEA3D format',
      loader: 'threejs',
      mimeType: 'application/sea3d',
      category: 'specialized',
      features: ['geometry', 'materials', 'animations', 'compression']
    });

    this.registerFormat({
      extension: 'wrl',
      name: 'VRML',
      description: 'Virtual Reality Modeling Language',
      loader: 'threejs',
      mimeType: 'model/vrml',
      category: 'legacy',
      features: ['geometry', 'materials', 'interactivity']
    });

    this.registerFormat({
      extension: 'x3d',
      name: 'X3D',
      description: 'Extensible 3D Graphics',
      loader: 'threejs',
      mimeType: 'model/x3d+xml',
      category: 'geometry',
      features: ['geometry', 'materials', 'animations', 'interactivity', 'physics']
    });

    // Special formats that can use both loaders
    this.registerFormat({
      extension: 'ifc',
      name: 'IFC',
      description: 'Industry Foundation Classes (BIM)',
      loader: 'threejs',
      mimeType: 'application/ifc',
      category: 'specialized',
      features: ['bim', 'architecture', 'construction', 'geometry', 'metadata']
    });
  }

  private static registerFormat(format: ModelFormatInfo): void {
    this.formats.set(format.extension.toLowerCase(), format);
  }

  /**
   * Get format information by extension
   */
  static getFormat(extension: string): ModelFormatInfo | undefined {
    return this.formats.get(extension.toLowerCase());
  }

  /**
   * Get all supported formats
   */
  static getAllFormats(): ModelFormatInfo[] {
    return Array.from(this.formats.values());
  }

  /**
   * Get formats by loader type
   */
  static getFormatsByLoader(loader: 'cesium' | 'threejs' | 'both'): ModelFormatInfo[] {
    return this.getAllFormats().filter(format => 
      format.loader === loader || format.loader === 'both'
    );
  }

  /**
   * Get formats by category
   */
  static getFormatsByCategory(category: ModelFormatInfo['category']): ModelFormatInfo[] {
    return this.getAllFormats().filter(format => format.category === category);
  }

  /**
   * Check if format is supported
   */
  static isSupported(extension: string): boolean {
    return this.formats.has(extension.toLowerCase());
  }

  /**
   * Get format features
   */
  static getFormatFeatures(extension: string): string[] {
    const format = this.getFormat(extension);
    return format ? format.features : [];
  }

  /**
   * Get recommended format for specific use case
   */
  static getRecommendedFormat(useCase: 'web' | 'mobile' | '3d-printing' | 'animation' | 'bim'): string {
    switch (useCase) {
      case 'web':
        return 'glb'; // Best for web due to compression and wide support
      case 'mobile':
        return 'gltf'; // Lighter than GLB, good for mobile
      case '3d-printing':
        return 'stl'; // Standard for 3D printing
      case 'animation':
        return 'fbx'; // Best for complex animations
      case 'bim':
        return 'ifc'; // Industry standard for BIM
      default:
        return 'glb';
    }
  }

  /**
   * Get format statistics
   */
  static getStatistics(): {
    total: number;
    byLoader: Record<string, number>;
    byCategory: Record<string, number>;
  } {
    const formats = this.getAllFormats();
    
    const byLoader = formats.reduce((acc, format) => {
      acc[format.loader] = (acc[format.loader] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byCategory = formats.reduce((acc, format) => {
      acc[format.category] = (acc[format.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: formats.length,
      byLoader,
      byCategory
    };
  }
}
