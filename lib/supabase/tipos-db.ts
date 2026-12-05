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
      }>;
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
      }, [
          {
            foreignKeyName: "tratamientos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
        ]>;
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
    };
    Enums: { estado_centro: "pendiente" | "aprobado" | "rechazado" };
    CompositeTypes: { [_ in never]: never };
  };
};
