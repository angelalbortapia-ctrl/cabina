' Código QR propio: versión 4, corrección L, modo bytes (hasta 78 letras). Regresa una matriz de 33 x 33 con 0 y 1.
function qrMatriz(s as string) as object
    ' --- campo de Galois
    ex = [] : lg = [] : x = 1
    for i = 0 to 255 : lg.push(0) : end for
    for i = 0 to 254
        ex.push(x) : lg[x] = i
        x = x * 2
        if x > 255 then x = xorE(x, 285)
    end for
    ' --- bits
    b = []
    meteBits(b, 4, 4) : meteBits(b, Len(s), 8)
    for i = 1 to Len(s) : meteBits(b, Asc(Mid(s, i, 1)), 8) : end for
    meteBits(b, 0, 4)
    while b.count() mod 8 <> 0 : b.push(0) : end while
    d = []
    for i = 0 to b.count() - 1 step 8
        v = 0
        for j = 0 to 7 : v = v * 2 + b[i + j] : end for
        d.push(v)
    end for
    r = 236
    while d.count() < 80
        d.push(r)
        if r = 236 then r = 17 else r = 236
    end while
    ' --- 20 bytes de corrección
    g = [1]
    for i = 0 to 19
        n = []
        for j = 0 to g.count() : n.push(0) : end for
        for j = 0 to g.count() - 1
            n[j] = xorE(n[j], g[j])
            if g[j] <> 0 then n[j + 1] = xorE(n[j + 1], ex[(lg[g[j]] + i) mod 255])
        end for
        g = n
    end for
    e = []
    for i = 0 to 19 : e.push(0) : end for
    for each v in d
        f = xorE(v, e[0]) : e.shift() : e.push(0)
        if f <> 0
            for j = 0 to 19
                if g[j + 1] <> 0 then e[j] = xorE(e[j], ex[(lg[g[j + 1]] + lg[f]) mod 255])
            end for
        end if
    end for
    for each v in e : d.push(v) : end for
    ' --- tablero: q es el dibujo, u marca lo ya ocupado
    q = [] : u = []
    for y = 0 to 32
        a = [] : c = []
        for i = 0 to 32 : a.push(0) : c.push(0) : end for
        q.push(a) : u.push(c)
    end for
    for each o in [[0, 0], [26, 0], [0, 26]]
        for y = -1 to 7
            for i = -1 to 7
                px = o[0] + i : py = o[1] + y
                if px >= 0 and px < 33 and py >= 0 and py < 33
                    m1 = i
                    if y < i then m1 = y
                    m2 = i
                    if y > i then m2 = y
                    v = 0
                    if m1 >= 0 and m2 <= 6
                        if m1 = 0 or m2 = 6 or (m1 >= 2 and m2 <= 4) then v = 1
                    end if
                    q[py][px] = v : u[py][px] = 1
                end if
            end for
        end for
    end for
    for y = -2 to 2
        for i = -2 to 2
            v = 0
            if Abs(y) = 2 or Abs(i) = 2 or (y = 0 and i = 0) then v = 1
            q[26 + y][26 + i] = v : u[26 + y][26 + i] = 1
        end for
    end for
    for i = 8 to 24
        v = 1 - (i mod 2)
        q[6][i] = v : u[6][i] = 1 : q[i][6] = v : u[i][6] = 1
    end for
    ' formato: corrección L, máscara 0 = 111011111000100
    fm = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0]
    p1 = [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]]
    p2 = [[8, 32], [8, 31], [8, 30], [8, 29], [8, 28], [8, 27], [8, 26], [25, 8], [26, 8], [27, 8], [28, 8], [29, 8], [30, 8], [31, 8], [32, 8]]
    for i = 0 to 14
        q[p1[i][1]][p1[i][0]] = fm[i] : u[p1[i][1]][p1[i][0]] = 1
        q[p2[i][1]][p2[i][0]] = fm[i] : u[p2[i][1]][p2[i][0]] = 1
    end for
    q[25][8] = 1 : u[25][8] = 1
    ' --- datos en zigzag con máscara (x + y) par
    t = [] : for each v in d : meteBits(t, v, 8) : end for
    k = 0 : sube = true : cx = 32
    while cx > 0
        if cx = 6 then cx = 5
        for w = 0 to 32
            y = w
            if sube then y = 32 - w
            for z = 0 to 1
                px = cx - z
                if u[y][px] = 0
                    v = 0
                    if k < t.count() then v = t[k]
                    k = k + 1
                    if (px + y) mod 2 = 0 then v = 1 - v
                    q[y][px] = v
                end if
            end for
        end for
        sube = not sube : cx = cx - 2
    end while
    return q
end function

sub meteBits(b as object, v as integer, n as integer)
    d = 1
    for i = 2 to n : d = d * 2 : end for
    while d >= 1
        if (v and d) <> 0 then b.push(1) else b.push(0)
        d = Int(d / 2)
        if d = 0 then exit while
    end while
end sub

function xorE(a as integer, b as integer) as integer
    return (a or b) and not (a and b)
end function
