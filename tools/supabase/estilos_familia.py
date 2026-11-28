# Estilos da família Bellacord (exemplos). Gera o SQL de atualização e o arquivo de dados do teste local.
import json, sys
E = {
 'Pandora': dict(fundo_img='', fcor='#f5f6ef', fgrad=False, fesc=0, amescla=True, afade=0, cx='contorno', cantos='retos', borda='lateral',
   dest='#b0263b', fonteT='fell', fonteX='cormorant', album_modo='linha', album_tit='Caderno vermelho', estilo='m:Ferro'),
 'Samuel Bellacord': dict(layout='direita', arte_fmt='inteira', fcor='#b4ad9b', fesc=0, amescla=True, afade=8, cx='papel', cantos='retos', borda='dupla',
   dest='#c8602a', fonteT='cormorant', fonteX='lora', album_modo='galeria', album_tit='Estudos'),
 'Ester Bellacord': dict(fcor='#ffffff', fesc=0, amescla=True, afade=0, cx='contorno', cantos='suaves', borda='fina', dest='#2f5fa8',
   fonteT='cormorant', album_modo='diario', album_tit='Diário de dança'),
 'Deborah Bellacord': dict(layout='direita', arte_fmt='quadrada', fcor='#f1e3ca', fesc=0, amescla=True, afade=6, cx='solida', cxcor='#e6d3ae', cxop=75,
   cantos='redondos', borda='nenhuma', dest='#3f7a3a', fonteT='marck', fonteX='lora', album_modo='galeria', album_tit='Herbário'),
 'Hana Bellacord Sasaya': dict(layout='direita', arte_fmt='alta', ay=30, fcor='#efebe8', fesc=0, amescla=True, afade=10, cx='contorno', cantos='retos', borda='lateral',
   dest='#c0262d', fonteT='mincho', fonteX='mincho', album_modo='linha', album_tit='Treinos'),
 'Chen Yu Sasaya': dict(layout='banner', fundo_img='arte/exemplos/chenyu.webp', fz=1.2, fx=50, fy=40, fblur=10, fesc=62, ffixo=True, fcor='#2b3a2a', fgrad=True,
   cx='vidro', cantos='redondos', borda='fina', dest='#e9a64a', fonteT='mincho', album_modo='galeria', album_tit='Aventuras (e o gato)'),
 'Caim': dict(layout='direita', arte_fmt='inteira', fcor='#3f3f3f', fesc=0, amescla=True, afade=0, cx='solida', cxcor='#1c1a19', cxop=92, cantos='retos',
   borda='dourada', cxsombra=True, dest='#3fb3ad', fonteT='pirata', album_modo='diario', album_tit='Diário de bordo'),
 'Rute': dict(layout='direita', arte_fmt='inteira', fcor='#a7a7a2', fesc=0, amescla=True, afade=0, cx='pergaminho', cantos='chanfro', borda='dupla',
   dest='#c04b3a', fonteT='pirata', album_modo='diario', album_tit='Cartazes de recompensa'),
 'Juliette Bellacord Moreau': dict(layout='direita', arte_fmt='retrato', fcor='#dcd58c', fgrad=True, fesc=0, amescla=True, afade=14, cx='vidro', cantos='redondos',
   borda='nenhuma', dest='#5a6b12', fonteT='uncial', album_modo='galeria', album_tit='Canções do bosque'),
 'Lorenzo Bellacord Bellini': dict(layout='direita', arte_fmt='inteira', fcor='#1a1310', fesc=0, amescla=True, afade=10, cx='contorno', cantos='retos', borda='fina',
   dest='#b48be0', fonteT='cormorant', fonteX='cormorant', album_modo='linha', album_tit='Programa de concertos'),
 'Selam Suali': dict(layout='direita', arte_fmt='retrato', ay=8, fcor='#ffffff', fesc=0, amescla=True, afade=0, cx='solida', cxcor='#3a2418', cxop=92,
   cantos='redondos', borda='dourada', dest='#d9a24a', fonteT='cormorant', album_modo='galeria', album_tit='Rodas de dança'),
}
# patente Ferro usa a moldura da patente
for k in ['Ester Bellacord', 'Chen Yu Sasaya', 'Rute', 'Lorenzo Bellacord Bellini']: E[k].setdefault('estilo', 'patente')
# Pandora: no livre, o bloco de texto troca o pergaminho escuro por cartão claro
if __name__ == '__main__':
    out = []
    for nome, d in E.items():
        out.append(f"update public.guilda_personagens set perfil = perfil || '{json.dumps(d, ensure_ascii=False)}'::jsonb where exemplo and nome = '{nome}';")
    print('\n'.join(out))
