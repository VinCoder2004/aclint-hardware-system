-- OPTIONAL DEVELOPMENT DATA ONLY.
-- Run only in a disposable/demo Supabase project, not in a live business database.

insert into public.products(category_id,name,sku,brand,supplier_name,description,unit,price,cost_price,image_url,is_active)
select c.id,p.name,p.sku,p.brand,p.supplier_name,p.description,p.unit,p.price,p.cost_price,p.image_url,true
from (values
  ('20V Cordless Drill Driver Kit','IS-PT-2048','IronClad','IronClad Industrial','power-tools','A dependable 20V drill driver with variable speed, a compact body, and a two-battery kit.','set',4290::numeric,3180::numeric,'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=85'),
  ('Premium Impact Socket Set','IS-HT-0091','IronClad','IronClad Industrial','hand-tools','Chrome-moly impact sockets with a durable case for shop and site use.','set',2490,1750,'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=900&q=85'),
  ('Heavy-Duty Masonry Drill Bit','IS-PT-0312','BuildPro','BuildPro Supply','power-tools','Carbide-tipped masonry bit for drilling into concrete and block.','pc',385,210,'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=85'),
  ('High-Tensile Hex Bolt M12','IS-FS-M1201','FixRight','FixRight Fasteners','fasteners','Zinc-finished high-tensile hex bolts for structural and general fastening.','pc',18,9.5,'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=85'),
  ('Industrial Safety Helmet','IS-SF-0024','SafeSite','SafeSite Industrial','safety','Adjustable industrial hard hat with comfortable harness and impact-resistant shell.','pc',560,330,'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=900&q=85'),
  ('Professional Combination Wrench Set','IS-HT-0068','IronClad','IronClad Industrial','hand-tools','A versatile metric wrench set with polished finish and organized pouch.','set',1790,1120,'https://images.unsplash.com/photo-1581147036324-c1c89c2c8b5c?auto=format&fit=crop&w=900&q=85'),
  ('Heavy-Duty Extension Cord 15m','IS-EL-1507','VoltEdge','VoltEdge Supply','electrical','Rugged extension cord for workshops and job sites.','pc',980,610,'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=85'),
  ('Foldable Aluminum Step Ladder','IS-ST-0406','BuildPro','BuildPro Supply','storage','Lightweight folding ladder with anti-slip steps for maintenance and installation.','pc',3250,2480,'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=85')
) as p(name,sku,brand,supplier_name,category_slug,description,unit,price,cost_price,image_url)
join public.categories c on c.slug=p.category_slug
on conflict (sku) do nothing;

insert into public.inventory(product_id,quantity_on_hand,reorder_level)
select p.id,s.quantity,s.reorder
from public.products p
join (values
  ('IS-PT-2048',23::numeric,12::numeric),('IS-HT-0091',48,15),('IS-PT-0312',86,20),
  ('IS-FS-M1201',1240,250),('IS-SF-0024',34,20),('IS-HT-0068',16,10),
  ('IS-EL-1507',9,12),('IS-ST-0406',6,5)
) as s(sku,quantity,reorder) on s.sku=p.sku
on conflict (product_id) do nothing;
