import { memo } from "@wordpress/element";
import { createPortal, memo } from "@wordpress/element";
import useActiveField from "../../hooks/useActiveField";
import useFieldSettingsPanel from "../../hooks/useFieldSettingsPanel";
import useFieldTypes from "../../hooks/useFieldTypes";
import getList from "../../list-functions";
import ExtensionNotice from "./ExtensionNotice";
import Panel from "../Panels/FieldSettings/Panel";

const FieldSettings = ( { field, parent, updateField } ) => {
	const isActive = useActiveField( state => state.fieldId === field._id );
	const { fieldTypes } = useFieldTypes();
	const { portalElement } = useFieldSettingsPanel();

	// Safe fallback to 'text' for not-recommended HTML5 field types.
	const ignore = [ 'datetime-local', 'month', 'tel', 'week' ];
	const type = ignore.includes( field.type ) ? 'text' : field.type;
	const typeInfo = fieldTypes[ type ];
	const available = type && typeInfo && ! typeInfo.disabled;

	const update = ( key, value ) => {
		if ( key.includes( '[' ) ) {
			// Get correct key in the last [].
			key = key.replace( /\]/g, '' ).split( '[' ).pop();
		}

		updateField( field._id, key, value );
	};

	return (
		<>
			{
				isActive && ! available && portalElement && createPortal(
					<div className="mb-field-settings">
						<ExtensionNotice field={ field } typeInfo={ typeInfo } />
					</div>,
					portalElement
				)
			}
			{
				isActive && available &&
				<Panel
					controls={ [ ...typeInfo.controls ] }
					field={ field }
					parent={ parent }
					updateField={ update }
				/>
			}
			{
				type === 'group' &&
				<SubFieldSettings
					field={ field }
					parent={ `${ parent }[${ field._id }][fields]` }
				/>
			}
		</>
	);
};

const SubFieldSettings = ( { field, parent } ) => {
	const { fields, ...fieldActions } = getList( field._id )();

	return fields.map( f => (
		<FieldSettings key={ f._id } field={ f } parent={ parent } updateField={ fieldActions.updateField } />
	) );
};

// Still need to memoize the field settings because group loads this component separately for each sub-field.
export default memo( FieldSettings, ( prev, next ) => {
	delete prev.field.fields;
	delete next.field.fields;

	return prev.parent === next.parent && JSON.stringify( prev.field ) === JSON.stringify( next.field );
} );