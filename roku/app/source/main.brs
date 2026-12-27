' Cabina para Roku. Main abre la app; RunScreenSaver la misma pantalla como protector, sin botones.
sub Main(args as dynamic)
    abre("app")
end sub

sub RunScreenSaver()
    abre("protector")
end sub

sub abre(modo as string)
    pantalla = CreateObject("roSGScreen")
    puerto = CreateObject("roMessagePort")
    pantalla.setMessagePort(puerto)
    escena = pantalla.CreateScene("Escena")
    pantalla.show()
    escena.modo = modo
    escena.observeField("salir", puerto)
    while true
        msg = wait(0, puerto)
        if type(msg) = "roSGScreenEvent"
            if msg.isScreenClosed() then return
        else if type(msg) = "roSGNodeEvent"
            if msg.getField() = "salir" then return
        end if
    end while
end sub
