// Tipos de la base (generados con Supabase a partir del esquema; solo la parte que usa la app).
// Regenerar cuando cambie el esquema.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Relacion = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Tabla<Row, Rel extends Relacion[] = []> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: Rel;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      provincias: Tabla<{ id: number; slug: string; nombre: string; lat: number; lng: number; orden: number }>;
      localidades: Tabla<{
        id: number;
        provincia_id: number;
        slug: string;
        nombre: string;
        lat: number;
        lng: number;
        poblacion: number | null;
        es_capital: boolean;
      }, [
          {
            foreignKeyName: "localidades_provincia_id_fkey";
            columns: ["provincia_id"];
            isOneToOne: false;
            referencedRelation: "provincias";
            referencedColumns: ["id"];
          },
        ]>;
      rubros: Tabla<{ id: number; slug: string; nombre: string; bajada: string; orden: number }>;
      categorias: Tabla<{ id: number; slug: string; nombre: string; rubro: string; orden: number; activa: boolean }, [
          {
            foreignKeyName: "categorias_rubro_fkey";
            columns: ["rubro"];
            isOneToOne: false;
            referencedRelation: "rubros";
            referencedColumns: ["slug"];
          },
        ]>;
      tratamientos: Tabla<{
        id: number;
        slug: string;
        nombre: string;
        categoria_id: number;
        palabras: string;
        orden: number;
        activo: boolean;
        tambien_en: number[];
      }, [
          {
            foreignKeyName: "tratamientos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
        ]>;
      centros: Tabla<{
        id: string;
        nombre: string;
        slug: string;
        profesional: string | null;
        whatsapp: string;
        instagram: string | null;
        direccion: string | null;
        localidad_id: number;
        lat: number;
        lng: number;
        descripcion: string | null;
        horarios: Json;
        fotos: string[];
        estado: "pendiente" | "aprobado" | "rechazado";
        destacado: boolean;
        verificado: boolean;
        es_ejemplo: boolean;
        consentimiento_en: string | null;
        creado_en: string;
        actualizado_en: string;
      }, [
          {
            foreignKeyName: "centros_localidad_id_fkey";
            columns: ["localidad_id"];
            isOneToOne: false;
            referencedRelation: "localidades";
            referencedColumns: ["id"];
          },
        ]>;
      centro_tratamientos: Tabla<{ centro_id: string; tratamiento_id: number }, [
          {
            foreignKeyName: "centro_tratamientos_centro_id_fkey";
            columns: ["centro_id"];
            isOneToOne: false;
            referencedRelation: "centros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "centro_tratamientos_tratamiento_id_fkey";
            columns: ["tratamiento_id"];
            isOneToOne: false;
            referencedRelation: "tratamientos";
            referencedColumns: ["id"];
          },
        ]>;
      lista_espera: Tabla<{
        id: number;
        nombre: string;
        whatsapp: string;
        terminos: string[];
        provincia_id: number | null;
        localidad_id: number | null;
        avisado: boolean;
        creado_en: string;
      }, [
          {
            foreignKeyName: "lista_espera_localidad_id_fkey";
            columns: ["localidad_id"];
            isOneToOne: false;
            referencedRelation: "localidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_provincia_id_fkey";
            columns: ["provincia_id"];
            isOneToOne: false;
            referencedRelation: "provincias";
            referencedColumns: ["id"];
          },
        ]>;
      admins: Tabla<{ user_id: string; creado_en: string }>;
      novedades: Tabla<{
        id: number;
        titulo: string;
        texto: string;
        fuente: string;
        fuente_url: string | null;
        buscar: string | null;
        fecha: string;
        publicada: boolean;
        creada_en: string;
      }>;
      centro_duenos: Tabla<
        { centro_id: string; email: string; user_id: string | null; creado_en: string },
        [
          {
            foreignKeyName: "centro_duenos_centro_id_fkey";
            columns: ["centro_id"];
            isOneToOne: true;
            referencedRelation: "centros";
            referencedColumns: ["id"];
          },
        ]
      >;
      herramientas: Tabla<{
        id: number;
        nombre: string;
        texto: string;
        url: string;
        boton: string | null;
        imagen: string | null;
        orden: number;
        publicada: boolean;
        creada_en: string;
      }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      buscar_centros: {
        Args: { p_terminos: string[]; p_localidad_id?: number; p_lat?: number; p_lng?: number };
        Returns: Json;
      };
      localidad_cercana: {
        Args: { p_lat: number; p_lng: number };
        Returns: {
          id: number;
          slug: string;
          nombre: string;
          provincia_id: number;
          provincia_slug: string;
          provincia_nombre: string;
        }[];
      };
      paginas_seo: { Args: never; Returns: { termino: string; localidad: string; actualizado: string }[] };
      centros_seo: { Args: never; Returns: { slug: string; actualizado: string }[] };
      pagina_seo: { Args: { p_termino: string; p_localidad: string }; Returns: Json };
      ficha_centro: { Args: { p_slug: string }; Returns: Json };
      sumarse_lista_espera: {
        Args: { p_nombre: string; p_whatsapp: string; p_terminos: string[]; p_localidad_id: number };
        Returns: undefined;
      };
      sumar_centro: { Args: { p: Json }; Returns: string };
      mis_centros: { Args: never; Returns: Json };
      guardar_mi_centro: { Args: { p_id: string; p: Json }; Returns: string[] };
      borrar_mi_centro: { Args: { p_id: string }; Returns: string[] };
      estadisticas_busquedas: { Args: { p_dias?: number }; Returns: Json };
    };
    Enums: { estado_centro: "pendiente" | "aprobado" | "rechazado" };
    CompositeTypes: { [_ in never]: never };
  };
};
