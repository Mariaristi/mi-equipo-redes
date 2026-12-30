"use client";
import { Avisos } from "./Avisos";
import { Proveedor } from "./estado";
import { Marca } from "./Logo";
import { Marco } from "./Marco";
import { Seda } from "./Seda";

export function Panel() {
  return (
    <>
      <Seda />
      <Proveedor
        alCargar={<div className="grid min-h-dvh place-items-center" role="status"><div className="grid justify-items-center gap-4 [animation:aparecer_.6s_.25s_both]"><Marca tam={46} /><p className="menor">Abriendo tu equipo…</p></div></div>}
        alFallar={(error, otra, muestra) => (
          <main className="grid min-h-dvh place-items-center px-6">
            <div className="grid max-w-[460px] justify-items-center gap-4 text-center">
              <Marca tam={52} /><h1 className="t-2">El panel no respondió</h1><p className="text-humo">{error}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2"><button type="button" className="boton fuerte" onClick={otra}>Probar otra vez</button><button type="button" className="boton" onClick={muestra}>Ver con datos de ejemplo</button></div>
            </div>
          </main>
        )}
      >
        <Marco />
        <Avisos />
      </Proveedor>
    </>
  );
}
