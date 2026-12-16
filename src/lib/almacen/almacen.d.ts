export function crearAlmacen({ claude, worker, local }: {
    claude: any;
    worker: any;
    local: any;
}): {
    modo: () => "claude" | "worker" | "local";
    abrir(db: any, uid: any): boolean;
    nube: () => boolean;
    cargar: (cb: any, err: any) => () => void;
    guardar: (item: any) => Promise<any>;
    borrar: (item: any) => Promise<any>;
    avisoDeError: (e: any) => any;
};
export function puertaNube(col: any): {
    suscribir: (cb: any, err: any) => any;
    guardar: (item: any) => Promise<void>;
    borrar: (item: any) => Promise<void>;
};
export function puertaLocal(storage: any, clave: any): {
    suscribir: (cb: any) => () => void;
    guardar: (item: any) => Promise<any>;
    borrar: (item: any) => Promise<any>;
};
