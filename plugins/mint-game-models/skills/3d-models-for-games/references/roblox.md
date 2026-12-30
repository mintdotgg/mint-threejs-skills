# Roblox

One stud is 0.28 m, so a meter is 3.57 studs. A mesh may have 20,000 triangles at most, and an upload 20 MB; every copy stays below both. Roblox looks along -Z, the models along +Z.

There are three parts: get the files into the place, then run one script that sizes and places everything, then look.

## 1a. With Roblox Studio connected (its own MCP server)

Studio has an MCP server built in. If its tools are missing and the user would like Claude to do the clicking: in Studio open **Assistant**, **…**, **Manage MCP Servers**, turn on **Enable Studio as MCP server**, turn on Claude Code or Claude Desktop under **Quick connect**, then start that app again.

1. `list_roblox_studios` gives the `studio_id` that every call needs. The place has to belong to a published game, because permissions are saved for each game.
2. Uploading needs two things that only the user can allow: `asset:read` and `asset:write` under **MCP Permissions**, **Publish & manage assets**, and a folder that is approved for uploads. Save the copies into that folder.
3. **Ask before you upload.** Name the models. An upload is a permanent asset of whoever owns the game, it goes through Roblox's moderation, and you cannot delete it.
4. Studio's own skill does the rest of the import; load it with Studio's `skill` tool: `rbx-import-asset`. Without it: `open_cloud_invoke`, `POST /assets/v1/assets`, asset type `Model`, display name = the file's name without `.glb`, the file as `model/gltf-binary`; ask `/assets/v1/operations/<id>` until it is done; then `insert_asset` with the asset ID.
5. Run the script below with `execute_luau` in Edit, then look with `screen_capture`.

## 1b. Without that connection

Write the clicks into a file for the user, with your script beside it as a text file:

1. If the game is running, press **Stop**. Then **File**, **Save to Roblox**. Importing puts the models into the user's own Roblox account, and that needs a saved game. Say so before.
2. **File**, **Import**. Open the folder with the copies, select all `.glb` files, **Open**, leave the settings as they are, **Import**. The models now stand somewhere, in a wrong size. That is normal.
3. Open the script file, copy everything. In Studio press `Ctrl+9` (Mac: `⌘9`), or **Window**, **Script**, **Command Bar**. Paste, then press the **Run** button beside it; where there is none, `Enter`.
4. **Window**, **Output** shows what the script says. The last line has to be "10 of 10 models placed", with your number. "… does not stand directly in Workspace" means that this file was not imported, or that its three numbers in the script are not those of the file.
5. Look at it, walk through it with **Play**, press **Stop**, then **File**, **Save to Roblox** again.

## 2. Size and place everything

One script for all models. Use only `--[[ ]]` for comments, because the command bar may put all lines into one. The three numbers are width, height and depth in meters: `meters` in each copy's `.json`, or the three numbers in its line of `models.md`. The names are the file's and its `rootName`.

```lua
local METER = 1 / 0.28
local MODELS = { --[[ file name, rootName, width, height and depth in meters, what players bump into ]]
	fox = { "low-poly-red-fox", "LowPolyRedFox", 0.208, 0.517, 1.1, "Hull" },
	pine = { "low-poly-game-pine-tree", "LowPolyGamePineTree", 2.753, 8, 2.753, "Trunk" },
	barn = { "low-poly-red-barn", "LowPolyRedBarn", 8.818, 9, 9.383, "PreciseConvexDecomposition" },
}
local PLACES = { --[[ which, x and z in studs, turn in degrees (0 looks along +Z), size ]]
	{ "fox", 12, -11, 15, 1 },
	{ "pine", -15, -27, 40, 1.1 },
	{ "pine", 16, -25, 160, 0.9 },
	{ "barn", 0, -70, 0, 1 },
}
local storage = game:GetService("ServerStorage")
local kept = storage:FindFirstChild("MintOriginals") or Instance.new("Folder")
kept.Name, kept.Parent = "MintOriginals", storage
local old = workspace:FindFirstChild("MintModels")
if old then old:Destroy() end
local group = Instance.new("Folder")
group.Name, group.Parent = "MintModels", workspace

local function isImport(top, m) --[[ something that the importer left directly in Workspace: this name, these proportions, a mesh, no script ]]
	if not top:IsA("PVInstance") or top:FindFirstChildWhichIsA("LuaSourceContainer", true) then return false end
	if not (top:IsA("MeshPart") or top:FindFirstChildWhichIsA("MeshPart", true)) then return false end
	local size, longest = top:IsA("Model") and top:GetExtentsSize() or top.Size, math.max(m[3], m[4], m[5])
	local scale = math.max(size.X, size.Y, size.Z) / longest
	local function off(w, d) return math.abs(size.X / scale - w) + math.abs(size.Y / scale - m[4]) + math.abs(size.Z / scale - d) end
	if math.min(off(m[3], m[5]), off(m[5], m[3])) > 0.1 * longest then return false end
	while top do
		if top.Name == m[1] or top.Name == m[2] then return true end
		local inside = top:GetChildren()
		top = #inside == 1 and inside[1] or nil
	end
	return false
end
for _, m in pairs(MODELS) do --[[ imports go out of the way first; the newest one is used, older ones are kept ]]
	for _, top in ipairs(workspace:GetChildren()) do
		if isImport(top, m) then
			print(top.Name .. " moved from Workspace to ServerStorage, MintOriginals")
			local older = kept:FindFirstChild(m[1])
			if older then older.Name = m[1] .. " (older)" end
			if not top:IsA("Model") then
				local holder = Instance.new("Model")
				top.Parent = holder
				top = holder
			end
			top.Name, top.Parent = m[1], kept
		end
	end
end

local placed = 0
for _, place in ipairs(PLACES) do
	local name, x, z, turn, size = table.unpack(place)
	local file, _, _, height, _, solid = table.unpack(MODELS[name])
	local source = kept:FindFirstChild(file)
	if not source then
		warn(file .. " does not stand directly in Workspace. Import it, or drag it there, then run this again.")
	else
		local model = source:Clone()
		model.Parent = group
		model:ScaleTo(model:GetScale() * height * size * METER / model:GetExtentsSize().Y)
		local rays = RaycastParams.new()
		rays.FilterDescendantsInstances, rays.RespectCanCollide = { group }, true
		local hit = workspace:Raycast(Vector3.new(x, 1000, z), Vector3.new(0, -2000, 0), rays)
		local middle, now = model:GetBoundingBox()
		local feet = CFrame.new(middle.Position - Vector3.new(0, now.Y / 2, 0))
		local goal = CFrame.new(x, hit and hit.Position.Y or 0, z) * CFrame.Angles(0, math.rad(turn), 0)
		model:PivotTo(goal * feet:Inverse() * model:GetPivot())
		for _, part in ipairs(model:GetDescendants()) do
			if part:IsA("MeshPart") then
				part.Anchored, part.DoubleSided = true, true
				part.CanCollide = solid ~= "None" and solid ~= "Trunk"
				if part.CanCollide then pcall(function() part.CollisionFidelity = Enum.CollisionFidelity[solid] end) end
			end
		end
		if solid == "Trunk" then
			local trunk = Instance.new("Part")
			trunk.Name, trunk.Anchored, trunk.Transparency = "Trunk", true, 1
			trunk.Size = Vector3.new(2.5, 12, 2.5)
			trunk.CFrame = goal * CFrame.new(0, 6, 0)
			trunk.Parent = model
		end
		placed = placed + 1
		print(string.format("%s: %.2f x %.2f x %.2f m, times %.2f", file, now.X * 0.28 / size, now.Y * 0.28 / size, now.Z * 0.28 / size, size))
	end
end
print(placed .. " of " .. #PLACES .. " models placed")
```

- It can run again: it moves the imported originals to `ServerStorage`, `MintOriginals`, and clones them, so a changed list rebuilds everything in `MintModels`. **What was moved or changed by hand inside `MintModels` is lost then: say so before, or have it dragged out of the folder first.** Clones share their mesh, which keeps a forest cheap. A file that is imported again is used from the next run on; the older import stays in `MintOriginals` as "… (older)".
- It takes only what stands directly in `Workspace`, has the name and the proportions of a file, a mesh and no script, and it prints what it moved. So a chair of the user's own that is called `Chair` stays where it is.
- What stands at a place and can be collided with counts as its ground, a grey box too. Move such boxes to `ServerStorage` before.
- `Hull` is right for animals, cars, rocks and furniture, `Box` for crates, `PreciseConvexDecomposition` for what players walk into, `Trunk` (a pillar in the middle) for trees, `None` for small things. The `twisted-tree` leans: take `Hull`.
- Characters with `motions` in their `.json` are placed standing still. Roblox's importer can take a skeleton and its motions (**Rig Type**, **Custom**), but we have not tried that with these files.
- To make something look at a point, take `math.deg(math.atan2(px - x, pz - z))` as its turn.
- Something to sit on: put a `Seat` (a part with a size like any other) where people shall sit, with `Anchored = true` and, over a model, `Transparency = 1`. Or build a log from parts.

## 3. When it looks wrong

- **The printed width and depth differ from `meters`** (they are printed for size 1, and the height is always right, because the script sets it): the import turned the model, or it is another one.
- **Grey or white:** many low-poly models have no texture but a color for each part. If the import lost them, set them from `parts` in the copy's `.json`, on the original in `MintOriginals`, and place everything again. Parts often share one name, so compare sizes:

```lua
local COLORS = { --[[ parts: width, height, depth in meters, color ]]
	{ 0.208, 0.369, 0.981, "a5673c" },
	{ 0.194, 0.324, 1.093, "93958d" },
}
local model = game:GetService("ServerStorage").MintOriginals["low-poly-red-fox"]
local meter = 0.517 / model:GetExtentsSize().Y --[[ its height in meters ]]
for _, part in ipairs(model:GetDescendants()) do
	if part:IsA("MeshPart") then
		local best, least
		for _, c in ipairs(COLORS) do
			local off = math.abs(part.Size.X * meter - c[1]) + math.abs(part.Size.Y * meter - c[2]) + math.abs(part.Size.Z * meter - c[3])
			if not least or off < least then best, least = c, off end
		end
		part.Color = Color3.fromHex(best[4])
	end
end
```

- **In a Rojo project** what you import lives in the place, not in the project folder. To keep it there, the user right-clicks the model in the **Explorer**, **Save to File**, and puts the `.rbxm` into a folder that `default.project.json` names. `rojo build` then takes it along; the live sync cannot set meshes.
