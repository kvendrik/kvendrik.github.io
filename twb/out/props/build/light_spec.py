"""how light each part becomes: (mesh, material) -> (triangles at most, largest error mm, kind[, options]). see light.py"""
SPEC={
 ('paper','cig_paper'):(1500,.03,'n'),('paper','filter'):(120,.03,'s'),('ember','ember'):(1500,.05,'n'),('ash','ash'):(4200,.10,'l'),
 ('stub','stub_paper'):(2900,.06,'n'),('stub','filter'):(150,.04,'s'),('stub','ash'):(1800,.12,'l'),
 ('tin_stub1','stub_paper'):(1500,.10,'n'),('tin_stub1','filter'):(90,.05,'s'),('tin_stub1','ash'):(500,.20,'l'),('tin_stub2','stub_paper'):(1500,.10,'n'),('tin_stub2','filter'):(90,.05,'s'),('tin_stub2','ash'):(500,.20,'l'),('tin_stub3','stub_paper'):(1400,.10,'n'),('tin_stub3','filter'):(90,.05,'s'),('tin_stub3','ash'):(500,.20,'l'),
 ('tin_base','tin'):(3400,.10,'n'),('tin_base','ash'):(1100,.20,'l'),('lid','tin'):(2800,.10,'n'),
 ('radio_body','radio'):(13000,.12,'n'),('led','led'):(60,.05,'s'),('radio_snow','snow_bits'):(900,.5,'l'),('cord','cable'):(4600,.35,'s'),('cord','snow_shade'):(300,1.,'s'),('cord','snow_bits'):(500,.6,'l'),
}
# the roll: 70,000 altogether. The cloth counts in its closed, half open and open form
R_=dict(t=(0,.55,.85,1.2),pose=.7)
SPEC.update({
 ('cartridge','round'):(3900,.03,'n'),
 ('roll_canvas','canvas'):(10500,.45,'n',{**R_,'lock':0,'uv':.6}),('roll_canvas','canvas_back'):(12600,.7,'s',{**R_,'n':.1,'closed':1.6,'n0':.9,'t':(0,.55,1.)}),('roll_canvas','canvas_parts'):(15000,.35,'n',{**R_,'n':.15,'pose':.7,'closed':4.,'t':(0,.2,.55,.85,1.2)}),
 ('roll_canvas','frost'):(2600,.9,'s',{**R_,'n':.15,'pose':.35}),('roll_canvas','snow_loose'):(1800,2.,'s',{**R_,'n':.15,'pose':.35}),('roll_canvas','snow_bits'):(2400,1.,'l',R_),
 ('roll_pocket_full','canvas_parts'):(5200,.3,'n',{**R_,'n':.15}),('bundle_shade','snow_shade'):(900,1.5,'s',{'alpha':20.}),('roll_pocket_full','frost'):(48,.5,'s'),
 ('snow_burn','snow_burn'):(1000,.08,'s'),('snow_radio1','snow_loose'):(700,.5,'s'),('snow_radio2','snow_loose'):(900,.4,'s'),('snow_radio1','snow_bits'):(800,.6,'l'),('snow_radio2','snow_bits'):(1000,.5,'l'),
 ('roll_suppressor','kit'):(1700,.08,'s'),('roll_magazine','kit'):(1300,.10,'s'),('roll_clip3','kit'):(800,.15,'s'),('strap_buckle','kit'):(700,.06,'s'),
})
SPEC[('radio_body','radio')]=(7700,.2,'n')
SPEC[('cord','snow_shade')]=(300,1.,'s',{'alpha':8.}); SPEC.pop(('snow_radio2','snow_loose')); SPEC.pop(('snow_radio2','snow_bits'))
SPEC[('cord','cable')]=(10400,.12,'s')
SPEC[('ash','ash')]=(3900,.10,'l'); SPEC[('ember','ember')]=(1500,.09,'n'); SPEC[('stub','ash')]=(1700,.2,'l')

