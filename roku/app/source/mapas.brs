' Los tres mapas pintados y la cuenta para poner una coordenada encima. Los usan el radar y tu vuelo.
function niveles() as object
    ' Los mapas se pintan con arma/pinta.py; k son pixeles por radián.
    return [
        { id: "z1", la: 19.52, lo: -99.13, k: 100192.55, disco: 1.0, km: [10, 20, 30], nom: "Ciudad" }
        { id: "z2", la: 19.45, lo: -99.05, k: 50967.392, disco: 1.0169, km: [20, 40, 60], nom: "Valle de México" }
        { id: "z3", la: 19.45, lo: -99.05, k: 15826.716, disco: 0.9474, km: [60, 120, 180], nom: "Centro del país" }
    ]
end function

function merc(la as float) as float
    return Log(Tan(0.785398163 + rad(la) / 2))
end function

function aPantalla(la as float, lo as float) as object
    n = m.niv[m.nivel]
    return [960 + rad(lo - n.lo) * n.k, 540 - (merc(la) - n.m0) * n.k]
end function

function aTierra(x as float, y as float) as object
    n = m.niv[m.nivel]
    q = n.m0 - (y - 540) / n.k
    return { la: (2 * Atn(Exp(q)) - 1.57079633) / 0.017453292519943, lo: n.lo + (x - 960) / n.k / 0.017453292519943 }
end function
