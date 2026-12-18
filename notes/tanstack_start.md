## Route Matching (top-down)

→ params.parse → validateSearch # all routes matched first

Route Loading — sequential, parent → child:
→ beforeLoad (parent) → beforeLoad (child) → ...
→ onError # error step sits here

Route Loading — parallel, all matched at once:
→ component.preload + loader # every matched route simultaneously
